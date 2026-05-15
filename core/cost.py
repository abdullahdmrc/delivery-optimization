
from __future__ import annotations
from dataclasses import dataclass

from core.models import Route, Vehicle
from core.distance import Matrix

@dataclass
class CostWeights:

    distance: float = 1.0          # α  (TL/km)
    time: float = 0.5              # β  (TL/dk)  
    fuel: float = 30.0             # γ  (TL/L)  
    capacity_penalty: float = 1e6

def evaluate_route(
    route: Route,
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
) -> Route:
   
    locs = route.locations

    
    remaining_load = sum(loc.demand for loc in route.stops())
    is_feasible = remaining_load <= vehicle.capacity

    total_distance = 0.0
    total_duration = 0.0
    total_fuel = 0.0

    for i in range(len(locs) - 1):
        from_loc = locs[i]
        to_loc = locs[i + 1]

        leg_distance = distance_matrix[from_loc.id][to_loc.id]
        leg_duration = duration_matrix[from_loc.id][to_loc.id]
        leg_fuel = leg_distance * vehicle.fuel_per_km(remaining_load)

        total_distance += leg_distance
        total_duration += leg_duration
        total_fuel += leg_fuel

        
        remaining_load -= to_loc.demand

    cost = (weights.distance * total_distance
            + weights.time * total_duration
            + weights.fuel * total_fuel)

    if not is_feasible:
        cost += weights.capacity_penalty

    
    route.distance_km = total_distance
    route.duration_min = total_duration
    route.fuel_liters = total_fuel
    route.is_feasible = is_feasible
    route.cost = cost

    return route
