
from __future__ import annotations
from dataclasses import dataclass, field
from typing import List, Optional, Dict

from core.models import Route, Vehicle
from core.distance import Matrix
from core.cost import CostWeights, evaluate_route
from core.neighborhood import all_neighbors, Move




@dataclass
class IterationLog:
    iteration: int
    current_cost: float
    best_cost: float
    move: Move
    was_uphill: bool        
    used_aspiration: bool   


@dataclass
class TabuSearchResult:
    """Algoritmanın final çıktısı."""
    best_route: Route
    initial_cost: float
    final_cost: float
    iterations_run: int
    stopped_reason: str               # 'max_iter' | 'no_improvement' | 'all_tabu'
    log: List[IterationLog] = field(default_factory=list)

    def improvement_pct(self) -> float:
        return (1 - self.final_cost / self.initial_cost) * 100



def tabu_search(
    initial_route: Route,
    distance_matrix: Matrix,
    duration_matrix: Matrix,
    vehicle: Vehicle,
    weights: CostWeights,
    *,
    max_iterations: int = 200,
    tabu_tenure: int = 7,
    no_improvement_limit: int = 50,
    verbose: bool = False,
) -> TabuSearchResult:
    

   
    current = initial_route
    if current.cost == float("inf"):  
        evaluate_route(current, distance_matrix, duration_matrix, vehicle, weights)

    
    best = Route(
        locations=list(current.locations),
        cost=current.cost,
        distance_km=current.distance_km,
        duration_min=current.duration_min,
        fuel_liters=current.fuel_liters,
        is_feasible=current.is_feasible,
    )
    initial_cost = current.cost

    
    tabu_until: Dict[Move, int] = {}

    log: List[IterationLog] = []
    no_improvement = 0
    stopped_reason = "max_iter"

    for iteration in range(max_iterations):
      
        candidates = []
        for nb_route, move in all_neighbors(current):
            evaluate_route(nb_route, distance_matrix, duration_matrix,
                           vehicle, weights)
            candidates.append((nb_route, move))

       
        best_neighbor: Optional[Route] = None
        best_move: Optional[Move] = None
        best_neighbor_cost = float("inf")
        chosen_via_aspiration = False

        for nb_route, move in candidates:
            is_tabu = move in tabu_until and tabu_until[move] > iteration
            aspires = nb_route.cost < best.cost  # GLOBAL rekoru kırıyor mu?

            if (not is_tabu) or aspires:
                if nb_route.cost < best_neighbor_cost:
                    best_neighbor = nb_route
                    best_move = move
                    best_neighbor_cost = nb_route.cost
                    chosen_via_aspiration = is_tabu and aspires

       
        if best_neighbor is None:
            stopped_reason = "all_tabu"
            break

      
        was_uphill = best_neighbor.cost > current.cost
        current = best_neighbor
        tabu_until[best_move] = iteration + tabu_tenure

       
        if current.cost < best.cost:
            best = Route(
                locations=list(current.locations),
                cost=current.cost,
                distance_km=current.distance_km,
                duration_min=current.duration_min,
                fuel_liters=current.fuel_liters,
                is_feasible=current.is_feasible,
            )
            no_improvement = 0
        else:
            no_improvement += 1

       
        log.append(IterationLog(
            iteration=iteration,
            current_cost=current.cost,
            best_cost=best.cost,
            move=best_move,
            was_uphill=was_uphill,
            used_aspiration=chosen_via_aspiration,
        ))

        if verbose:
            tag = ""
            if chosen_via_aspiration: tag = " [ASPIRATION]"
            elif was_uphill:           tag = " [UPHILL]"
            print(f"  iter {iteration:>3}  "
                  f"current={current.cost:>8.2f}  "
                  f"best={best.cost:>8.2f}  "
                  f"{best_move}{tag}")

      
        if no_improvement >= no_improvement_limit:
            stopped_reason = "no_improvement"
            break

    return TabuSearchResult(
        best_route=best,
        initial_cost=initial_cost,
        final_cost=best.cost,
        iterations_run=len(log),
        stopped_reason=stopped_reason,
        log=log,
    )
