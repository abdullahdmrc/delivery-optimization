
from __future__ import annotations
from dataclasses import dataclass, field
from typing import List

from core.models import Location, Vehicle, Route
from core.distance import Matrix
from core.cost import CostWeights, evaluate_route
from core.neighborhood import nearest_neighbor_route
from core.tabu_search import tabu_search, IterationLog


@dataclass
class TripSolution:
    route: Route                   
    iterations_run: int = 0         
    log: List[IterationLog] = field(default_factory=list)


@dataclass
class MultiTripResult:
    
    trips: List[TripSolution]

    @property
    def total_cost(self) -> float:
        return sum(t.route.cost for t in self.trips)

    @property
    def total_distance_km(self) -> float:
        return sum(t.route.distance_km for t in self.trips)

    @property
    def total_duration_min(self) -> float:
        return sum(t.route.duration_min for t in self.trips)

    @property
    def total_fuel_liters(self) -> float:
        return sum(t.route.fuel_liters for t in self.trips)

    @property
    def is_feasible(self) -> bool:
        return all(t.route.is_feasible for t in self.trips)

    @property
    def total_iterations(self) -> int:
        return sum(t.iterations_run for t in self.trips)

    def flatten_locations(self, depot: Location) -> List[Location]:
        if not self.trips:
            return [depot, depot]
        flat: List[Location] = [depot]
        for t in self.trips:
            flat.extend(t.route.locations[1:-1])
            flat.append(depot)
        return flat


def _validate_no_oversized_stop(stops: List[Location], capacity: float) -> None:
    for s in stops:
        if s.demand > capacity:
            raise ValueError(
                f"'{s.name}' durağının yükü ({s.demand:.1f} kg) araç kapasitesini "
                f"({capacity:.1f} kg) aşıyor. Tek bir durak tek seferde sığmadığı "
                f"için multi-trip de çözüm üretemez. Yükü azalt veya araç "
                f"kapasitesini büyüt."
            )


def assign_trips_input_order(
    stops: List[Location],
    capacity: float,
) -> List[List[Location]]:
   
    trips: List[List[Location]] = []
    current: List[Location] = []
    load = 0.0
    for s in stops:
        if load + s.demand <= capacity:
            current.append(s)
            load += s.demand
        else:
            if current:
                trips.append(current)
            current = [s]
            load = s.demand
    if current:
        trips.append(current)
    return trips


def assign_trips_capacity_nn(
    depot: Location,
    stops: List[Location],
    capacity: float,
    distance_matrix: Matrix,
) -> List[List[Location]]:
    
    unvisited = list(stops)
    trips: List[List[Location]] = []

    while unvisited:
        trip: List[Location] = []
        capacity_left = capacity
        current_id = depot.id

        while unvisited:
           
            fits = [s for s in unvisited if s.demand <= capacity_left]
            if not fits:
                break  
            nearest = min(fits, key=lambda s: distance_matrix[current_id][s.id])
            trip.append(nearest)
            unvisited.remove(nearest)
            capacity_left -= nearest.demand
            current_id = nearest.id

        if not trip:
            biggest = max(unvisited, key=lambda s: s.demand)
            raise ValueError(
                f"'{biggest.name}' ({biggest.demand:.1f}kg) hiçbir sefere "
                f"sığmıyor — kapasite ({capacity:.1f}kg)."
            )
        trips.append(trip)

    return trips



def _route_with_evaluation(
    depot: Location,
    trip_stops: List[Location],
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
) -> Route:
    
    route = Route(locations=[depot] + trip_stops + [depot])
    evaluate_route(route, distance_matrix, duration_matrix, vehicle, weights)
    return route


def solve_naive_multi(
    depot: Location,
    stops: List[Location],
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
) -> MultiTripResult:
    _validate_no_oversized_stop(stops, vehicle.capacity)
    trip_assignments = assign_trips_input_order(stops, vehicle.capacity)
    trips: List[TripSolution] = []
    for trip_stops in trip_assignments:
        route = _route_with_evaluation(depot, trip_stops, distance_matrix,
                                       duration_matrix, vehicle, weights)
        trips.append(TripSolution(route=route))
    return MultiTripResult(trips=trips)


def solve_nn_multi(
    depot: Location,
    stops: List[Location],
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
) -> MultiTripResult:
    _validate_no_oversized_stop(stops, vehicle.capacity)
    trip_assignments = assign_trips_capacity_nn(
        depot, stops, vehicle.capacity, distance_matrix
    )
    trips: List[TripSolution] = []
    for trip_stops in trip_assignments:
        route = _route_with_evaluation(depot, trip_stops, distance_matrix,
                                       duration_matrix, vehicle, weights)
        trips.append(TripSolution(route=route))
    return MultiTripResult(trips=trips)


def solve_tabu_multi(
    depot: Location,
    stops: List[Location],
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
    *,
    max_iterations: int = 200,
    tabu_tenure: int = 7,
    no_improvement_limit: int = 50,
) -> MultiTripResult:
    _validate_no_oversized_stop(stops, vehicle.capacity)

   
    candidate_assignments: List[List[List[Location]]] = [
        assign_trips_capacity_nn(depot, stops, vehicle.capacity, distance_matrix),
        assign_trips_input_order(stops, vehicle.capacity),
    ]

    
    best_mt: MultiTripResult | None = None

    for assignment in candidate_assignments:
        trips: List[TripSolution] = []
        for trip_stops in assignment:
            initial_route = _route_with_evaluation(
                depot, trip_stops, distance_matrix, duration_matrix, vehicle, weights
            )

           
            if len(trip_stops) <= 1:
                trips.append(TripSolution(route=initial_route))
                continue

            result = tabu_search(
                initial_route=initial_route,
                distance_matrix=distance_matrix,
                duration_matrix=duration_matrix,
                vehicle=vehicle,
                weights=weights,
                max_iterations=max_iterations,
                tabu_tenure=tabu_tenure,
                no_improvement_limit=no_improvement_limit,
            )
            trips.append(TripSolution(
                route=result.best_route,
                iterations_run=result.iterations_run,
                log=result.log,
            ))

        candidate_mt = MultiTripResult(trips=trips)

        if best_mt is None or candidate_mt.total_cost < best_mt.total_cost:
            best_mt = candidate_mt

    
    assert best_mt is not None
    return best_mt


def needs_multi_trip(stops: List[Location], capacity: float) -> bool:
    total_demand = sum(s.demand for s in stops)
    return total_demand > capacity


def estimated_trip_count(stops: List[Location], capacity: float) -> int:
    if capacity <= 0:
        return 0
    total = sum(s.demand for s in stops)
    if total <= 0:
        return 0
    import math
    return max(1, math.ceil(total / capacity))
