
from __future__ import annotations
from typing import List

from fastapi import APIRouter, HTTPException

from api.models import (
    OptimizeRequest,
    OptimizeResponse,
    LocationDTO,
    RouteMetricsDTO,
    StrategyResultDTO,
    IterationPointDTO,
    TripDTO,
    HealthResponse,
)
from core.models import Location, Vehicle, Route
from core.cost import CostWeights, evaluate_route
from core.neighborhood import nearest_neighbor_route
from core.tabu_search import tabu_search
from core.multi_trip import (
    needs_multi_trip,
    solve_naive_multi,
    solve_nn_multi,
    solve_tabu_multi,
    MultiTripResult,
)
from core.providers import DistanceProvider, HaversineProvider, GoogleProvider, OSRMProvider
from config import settings


router = APIRouter()


def _build_locations(req: OptimizeRequest) -> List[Location]:
    
    locations: List[Location] = [
        Location(id=0, name=req.depot.name, lat=req.depot.lat,
                 lon=req.depot.lon, demand=0.0)
    ]
    for i, p in enumerate(req.delivery_points, start=1):
        locations.append(Location(id=i, name=p.name, lat=p.lat,
                                   lon=p.lon, demand=p.demand))
    return locations


def _select_provider(req: OptimizeRequest) -> DistanceProvider:
    
    if req.provider == "google":
        if not settings.google_api_key:
            raise HTTPException(
                status_code=400,
                detail="provider='google' istendi ama GOOGLE_MAPS_API_KEY yapılandırılmamış."
            )
        return GoogleProvider(api_key=settings.google_api_key)
    if req.provider == "osrm":
        return OSRMProvider()
    return HaversineProvider(traffic_hour=req.traffic_hour)


def _route_to_metrics(r: Route) -> RouteMetricsDTO:
    return RouteMetricsDTO(
        cost=r.cost,
        distance_km=r.distance_km,
        duration_min=r.duration_min,
        fuel_liters=r.fuel_liters,
        is_feasible=r.is_feasible,
    )


def _route_to_dtos(r: Route) -> List[LocationDTO]:
    return [LocationDTO(name=l.name, lat=l.lat, lon=l.lon, demand=l.demand)
            for l in r.locations]



@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        google_api_configured=bool(settings.google_api_key),
    )


def _multi_trip_to_response(
    mt: MultiTripResult,
    depot: Location,
) -> tuple[List[LocationDTO], RouteMetricsDTO, List[TripDTO]]:
    flat_locs = mt.flatten_locations(depot)
    flat_dto = [
        LocationDTO(name=l.name, lat=l.lat, lon=l.lon, demand=l.demand)
        for l in flat_locs
    ]

    
    aggregated = RouteMetricsDTO(
        cost=mt.total_cost,
        distance_km=mt.total_distance_km,
        duration_min=mt.total_duration_min,
        fuel_liters=mt.total_fuel_liters,
        is_feasible=mt.is_feasible,
    )

    
    trips_dto: List[TripDTO] = []
    for trip in mt.trips:
        seq = [
            LocationDTO(name=l.name, lat=l.lat, lon=l.lon, demand=l.demand)
            for l in trip.route.locations
        ]
        trip_metrics = RouteMetricsDTO(
            cost=trip.route.cost,
            distance_km=trip.route.distance_km,
            duration_min=trip.route.duration_min,
            fuel_liters=trip.route.fuel_liters,
            is_feasible=trip.route.is_feasible,
        )
        trips_dto.append(TripDTO(sequence=seq, metrics=trip_metrics))

    return flat_dto, aggregated, trips_dto


@router.post("/optimize", response_model=OptimizeResponse)
def optimize(req: OptimizeRequest) -> OptimizeResponse:
    locations = _build_locations(req)
    depot = locations[0]
    delivery_points = locations[1:]

    vehicle = Vehicle(
        capacity=req.vehicle.capacity,
        base_fuel_consumption=req.vehicle.base_fuel_consumption,
        load_fuel_factor=req.vehicle.load_fuel_factor,
    )
    weights = CostWeights(
        distance=req.weights.distance,
        time=req.weights.time,
        fuel=req.weights.fuel,
        capacity_penalty=req.weights.capacity_penalty,
    )

    
    provider = _select_provider(req)
    try:
        distance_matrix, duration_matrix = provider.get_matrices(locations)
    except Exception as e:
        raise HTTPException(status_code=502,
                            detail=f"Distance provider hatası: {e}")

    
    multi = needs_multi_trip(delivery_points, vehicle.capacity)

    if not multi:
        naive = Route(locations=[depot] + delivery_points + [depot])
        evaluate_route(naive, distance_matrix, duration_matrix, vehicle, weights)

        nn = nearest_neighbor_route(depot, delivery_points, distance_matrix)
        evaluate_route(nn, distance_matrix, duration_matrix, vehicle, weights)

        result = tabu_search(
            initial_route=nn,
            distance_matrix=distance_matrix,
            duration_matrix=duration_matrix,
            vehicle=vehicle,
            weights=weights,
            max_iterations=req.tabu_params.max_iterations,
            tabu_tenure=req.tabu_params.tabu_tenure,
            no_improvement_limit=req.tabu_params.no_improvement_limit,
        )

        comparison = [
            StrategyResultDTO(
                strategy="naive",
                sequence_ids=[l.id for l in naive.locations],
                metrics=_route_to_metrics(naive),
            ),
            StrategyResultDTO(
                strategy="nearest_neighbor",
                sequence_ids=[l.id for l in nn.locations],
                metrics=_route_to_metrics(nn),
            ),
            StrategyResultDTO(
                strategy="tabu_search",
                sequence_ids=[l.id for l in result.best_route.locations],
                metrics=_route_to_metrics(result.best_route),
            ),
        ]

        return OptimizeResponse(
            optimized_route=_route_to_dtos(result.best_route),
            metrics=_route_to_metrics(result.best_route),
            comparison=comparison,
            iterations_run=result.iterations_run,
            stopped_reason=result.stopped_reason,
            provider_used=provider.name,
            iteration_log=[
                IterationPointDTO(
                    iteration=e.iteration,
                    current_cost=e.current_cost,
                    best_cost=e.best_cost,
                    was_uphill=e.was_uphill,
                    used_aspiration=e.used_aspiration,
                )
                for e in result.log
            ],
            is_multi_trip=False,
            trips=None,
        )

    try:
        naive_mt = solve_naive_multi(
            depot, delivery_points, distance_matrix, duration_matrix,
            vehicle, weights,
        )
        nn_mt = solve_nn_multi(
            depot, delivery_points, distance_matrix, duration_matrix,
            vehicle, weights,
        )
        tabu_mt = solve_tabu_multi(
            depot, delivery_points, distance_matrix, duration_matrix,
            vehicle, weights,
            max_iterations=req.tabu_params.max_iterations,
            tabu_tenure=req.tabu_params.tabu_tenure,
            no_improvement_limit=req.tabu_params.no_improvement_limit,
        )
    except ValueError as e:
       
        raise HTTPException(status_code=400, detail=str(e))

    def _mt_strategy(name: str, mt: MultiTripResult) -> StrategyResultDTO:
        flat = mt.flatten_locations(depot)
        return StrategyResultDTO(
            strategy=name,
            sequence_ids=[l.id for l in flat],
            metrics=RouteMetricsDTO(
                cost=mt.total_cost,
                distance_km=mt.total_distance_km,
                duration_min=mt.total_duration_min,
                fuel_liters=mt.total_fuel_liters,
                is_feasible=mt.is_feasible,
            ),
        )

    comparison = [
        _mt_strategy("naive", naive_mt),
        _mt_strategy("nearest_neighbor", nn_mt),
        _mt_strategy("tabu_search", tabu_mt),
    ]

    
    flat_dto, aggregated_metrics, trips_dto = _multi_trip_to_response(tabu_mt, depot)

    combined_log: List[IterationPointDTO] = []
    iter_offset = 0
    for trip in tabu_mt.trips:
        for e in trip.log:
            combined_log.append(IterationPointDTO(
                iteration=iter_offset + e.iteration,
                current_cost=e.current_cost,
                best_cost=e.best_cost,
                was_uphill=e.was_uphill,
                used_aspiration=e.used_aspiration,
            ))
        iter_offset += len(trip.log)

    return OptimizeResponse(
        optimized_route=flat_dto,
        metrics=aggregated_metrics,
        comparison=comparison,
        iterations_run=tabu_mt.total_iterations,
        stopped_reason=f"multi_trip_{len(tabu_mt.trips)}_seferlik",
        provider_used=provider.name,
        iteration_log=combined_log,
        is_multi_trip=True,
        trips=trips_dto,
    )
