
from __future__ import annotations
from typing import List, Optional, Literal
from pydantic import BaseModel, Field



class LocationDTO(BaseModel):
    
    name: str
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    demand: float = Field(0.0, ge=0)


class VehicleDTO(BaseModel):
    capacity: float = Field(200.0, gt=0, description="kg")
    base_fuel_consumption: float = Field(9.0, gt=0, description="L/100km boşken")
    load_fuel_factor: float = Field(0.05, ge=0, description="100kg başına ek tüketim oranı")


class WeightsDTO(BaseModel):
    distance: float = Field(1.0, ge=0)
    time: float = Field(0.5, ge=0)
    fuel: float = Field(30.0, ge=0)
    capacity_penalty: float = Field(1e6, ge=0)


class TabuParamsDTO(BaseModel):
    max_iterations: int = Field(200, ge=1, le=5000)
    tabu_tenure: int = Field(7, ge=1, le=100)
    no_improvement_limit: int = Field(50, ge=1, le=1000)


class OptimizeRequest(BaseModel):
    
    depot: LocationDTO
    delivery_points: List[LocationDTO] = Field(..., min_length=1, max_length=50)
    vehicle: VehicleDTO = Field(default_factory=VehicleDTO)
    weights: WeightsDTO = Field(default_factory=WeightsDTO)
    tabu_params: TabuParamsDTO = Field(default_factory=TabuParamsDTO)
    provider: Literal["haversine", "google", "osrm"] = "osrm"
    traffic_hour: Optional[int] = Field(None, ge=0, le=23,
                                        description="haversine için mock trafik saati")


class RouteMetricsDTO(BaseModel):
    cost: float
    distance_km: float
    duration_min: float
    fuel_liters: float
    is_feasible: bool


class StrategyResultDTO(BaseModel):
    strategy: str
    sequence_ids: List[int]               
    metrics: RouteMetricsDTO


class IterationPointDTO(BaseModel):
    iteration: int
    current_cost: float
    best_cost: float
    was_uphill: bool
    used_aspiration: bool


class TripDTO(BaseModel):
    sequence: List[LocationDTO]
    metrics: RouteMetricsDTO


class OptimizeResponse(BaseModel):
    
    optimized_route: List[LocationDTO]                      
    metrics: RouteMetricsDTO              
    comparison: List[StrategyResultDTO]   
    iterations_run: int
    stopped_reason: str
    provider_used: str
    iteration_log: List[IterationPointDTO] = []   
    
    is_multi_trip: bool = False           
    trips: Optional[List[TripDTO]] = None 


class HealthResponse(BaseModel):
    status: str = "ok"
    google_api_configured: bool
