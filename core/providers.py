
from __future__ import annotations
from abc import ABC, abstractmethod
from typing import List, Optional, Tuple

from core.models import Location
from core.distance import (
    Matrix,
    build_distance_matrix,
    build_duration_matrix,
    traffic_multiplier,
)



class DistanceProvider(ABC):

    @abstractmethod
    def get_matrices(self, locations: List[Location]) -> Tuple[Matrix, Matrix]:
        ...

    @property
    @abstractmethod
    def name(self) -> str:
        ...




class HaversineProvider(DistanceProvider):
   

    def __init__(self, traffic_hour: Optional[int] = None):
       
        self.traffic_hour = traffic_hour

    @property
    def name(self) -> str:
        return "haversine"

    def get_matrices(self, locations: List[Location]) -> Tuple[Matrix, Matrix]:
        distance = build_distance_matrix(locations)
        mult = (traffic_multiplier(self.traffic_hour)
                if self.traffic_hour is not None else 1.0)
        duration = build_duration_matrix(distance, traffic_mult=mult)
        return distance, duration




class GoogleProvider(DistanceProvider):
    
    BASE_URL = "https://maps.googleapis.com/maps/api/distancematrix/json"

    MAX_ELEMENTS_PER_REQUEST = 90

    def __init__(self, api_key: str, departure_time: str = "now",
                 traffic_model: str = "best_guess"):
        if not api_key:
            raise ValueError("Google API key boş olamaz.")
        self.api_key = api_key
        self.departure_time = departure_time
        self.traffic_model = traffic_model

    @property
    def name(self) -> str:
        return "google"

    def get_matrices(self, locations: List[Location]) -> Tuple[Matrix, Matrix]:
        import httpx

        n = len(locations)
       
        chunk_size = max(1, self.MAX_ELEMENTS_PER_REQUEST // n)

        
        distance: Matrix = [[0.0] * n for _ in range(n)]
        duration: Matrix = [[0.0] * n for _ in range(n)]

       
        origins_str = "|".join(f"{loc.lat},{loc.lon}" for loc in locations)

        with httpx.Client(timeout=30.0) as client:
            
            for chunk_start in range(0, n, chunk_size):
                chunk_end = min(chunk_start + chunk_size, n)
                chunk_locs = locations[chunk_start:chunk_end]
                dests_str = "|".join(f"{loc.lat},{loc.lon}" for loc in chunk_locs)

                params = {
                    "origins":        origins_str,
                    "destinations":   dests_str,
                    "mode":           "driving",
                    "departure_time": self.departure_time,
                    "traffic_model":  self.traffic_model,
                    "key":            self.api_key,
                }

                r = client.get(self.BASE_URL, params=params)
                r.raise_for_status()
                data = r.json()

                if data.get("status") != "OK":
                    raise RuntimeError(
                        f"Google Distance Matrix API hata: {data.get('status')} "
                        f"- {data.get('error_message', '')}"
                    )

               
                for i, row in enumerate(data["rows"]):
                    for local_j, element in enumerate(row["elements"]):
                        j = chunk_start + local_j
                        if i == j:
                            continue
                        if element.get("status") != "OK":
                            
                            distance[i][j] = 999999.0
                            duration[i][j] = 999999.0
                            continue
                        distance[i][j] = element["distance"]["value"] / 1000.0     # km
                        dur_field = element.get("duration_in_traffic") or element["duration"]
                        duration[i][j] = dur_field["value"] / 60.0                  # dk

        return distance, duration



class OSRMProvider(DistanceProvider):

    BASE_URL = "https://router.project-osrm.org/table/v1/driving"

    def __init__(self, timeout_sec: float = 30.0):
        self.timeout_sec = timeout_sec

    @property
    def name(self) -> str:
        return "osrm"

    def get_matrices(self, locations: List[Location]) -> Tuple[Matrix, Matrix]:
        import httpx

        n = len(locations)

       
        coords = ";".join(f"{loc.lon},{loc.lat}" for loc in locations)
        url = f"{self.BASE_URL}/{coords}"

       
        params = {"annotations": "distance,duration"}

        with httpx.Client(timeout=self.timeout_sec) as client:
            r = client.get(url, params=params)
            r.raise_for_status()
            data = r.json()

        if data.get("code") != "Ok":
            raise RuntimeError(
                f"OSRM API hata: {data.get('code')} - {data.get('message', '')}"
            )

      
        raw_dist = data.get("distances")
        raw_dur = data.get("durations")
        if raw_dist is None or raw_dur is None:
            raise RuntimeError("OSRM cevabında distances/durations yok")

        distance: Matrix = [[0.0] * n for _ in range(n)]
        duration: Matrix = [[0.0] * n for _ in range(n)]

        for i in range(n):
            for j in range(n):
                if i == j:
                    continue
                d_m = raw_dist[i][j]
                t_s = raw_dur[i][j]
                if d_m is None or t_s is None:
                    distance[i][j] = 999999.0
                    duration[i][j] = 999999.0
                    continue
                distance[i][j] = d_m / 1000.0      # km
                duration[i][j] = t_s / 60.0        # minute(s)

        return distance, duration
