

from dataclasses import dataclass, field
from typing import List


@dataclass(frozen=True) 
class Location:
    
    id: int
    name: str
    lat: float          #  (latitude)
    lon: float          #  (longitude)
    demand: float = 0.0 

    def __repr__(self) -> str:
        return f"Loc({self.id}: {self.name})"


@dataclass
class Vehicle:
    
    capacity: float                  
    base_fuel_consumption: float     
    load_fuel_factor: float = 0.05   

    def fuel_per_km(self, current_load_kg: float) -> float:
        load_penalty = 1.0 + (current_load_kg / 100.0) * self.load_fuel_factor
        return (self.base_fuel_consumption / 100.0) * load_penalty


@dataclass
class Route:
    locations: List[Location]
    cost: float = float("inf")
    distance_km: float = 0.0
    duration_min: float = 0.0
    fuel_liters: float = 0.0
    is_feasible: bool = True       

    def stops(self) -> List[Location]:
        return self.locations[1:-1]

    def stop_count(self) -> int:
        return len(self.locations) - 2   

    def total_demand(self) -> float:
        return sum(loc.demand for loc in self.stops())

    def __len__(self) -> int:
        return len(self.locations)

    def __repr__(self) -> str:
        seq = " -> ".join(str(loc.id) for loc in self.locations)
        return (
            f"Route({seq} | cost={self.cost:.2f} "
            f"dist={self.distance_km:.1f}km dur={self.duration_min:.0f}min "
            f"fuel={self.fuel_liters:.2f}L)"
        )
