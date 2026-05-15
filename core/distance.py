
from __future__ import annotations
import math
from dataclasses import dataclass
from typing import List

from core.models import Location


Matrix = List[List[float]]



EARTH_RADIUS_KM = 6371.0   


DEFAULT_CIRCUITY_FACTOR = 1.35

DEFAULT_AVG_SPEED_KMH = 40.0


# --- Haversine ---

def haversine_km(loc_a: Location, loc_b: Location) -> float:
    lat1, lon1 = math.radians(loc_a.lat), math.radians(loc_a.lon)
    lat2, lon2 = math.radians(loc_b.lat), math.radians(loc_b.lon)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (math.sin(dlat / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return EARTH_RADIUS_KM * c



def traffic_multiplier(hour: int) -> float:
    if 0 <= hour < 7 or 22 <= hour < 24:   
        return 1.0
    if 7 <= hour < 10:                     
        return 1.6
    if 10 <= hour < 16:                    
        return 1.2
    if 16 <= hour < 20:                     
        return 1.8
    return 1.1                              


def build_distance_matrix(
    locations: List[Location],
    circuity: float = DEFAULT_CIRCUITY_FACTOR,
) -> Matrix:
    n = len(locations)
    matrix: Matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            d = haversine_km(locations[i], locations[j]) * circuity
            matrix[i][j] = d
            matrix[j][i] = d
    return matrix


def build_duration_matrix(
    distance_matrix: Matrix,
    avg_speed_kmh: float = DEFAULT_AVG_SPEED_KMH,
    traffic_mult: float = 1.0,
) -> Matrix:
   
    n = len(distance_matrix)
    matrix: Matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i == j:
                continue
            hours = distance_matrix[i][j] / avg_speed_kmh
            matrix[i][j] = hours * 60.0 * traffic_mult
    return matrix




def format_matrix(matrix: Matrix, labels: List[str], unit: str = "") -> str:
    n = len(matrix)
    header = "      " + " ".join(f"{labels[j]:>6}" for j in range(n))
    lines = [header]
    for i in range(n):
        row = " ".join(f"{matrix[i][j]:>6.1f}" for j in range(n))
        lines.append(f"{labels[i]:>4}  {row}")
    return "\n".join(lines) + (f"   ({unit})" if unit else "")
