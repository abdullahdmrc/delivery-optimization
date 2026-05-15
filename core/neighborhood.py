
from __future__ import annotations
from dataclasses import dataclass
from typing import Iterator, Tuple, List, FrozenSet

from core.models import Route, Location
from core.distance import Matrix


@dataclass(frozen=True)
class Move:
    operator: str
    key: FrozenSet[int]

    def __repr__(self) -> str:
        return f"Move({self.operator}, {sorted(self.key)})"



def nearest_neighbor_route(
    depot: Location,
    stops: List[Location],
    distance_matrix: Matrix,
) -> Route:
    unvisited = list(stops)
    sequence: List[Location] = [depot]
    current = depot

    while unvisited:
        next_loc = min(unvisited, key=lambda s: distance_matrix[current.id][s.id])
        sequence.append(next_loc)
        unvisited.remove(next_loc)
        current = next_loc

    sequence.append(depot)  
    return Route(locations=sequence)


def swap_neighbors(route: Route) -> Iterator[Tuple[Route, Move]]:
    
    locs = route.locations
    n = len(locs)
    
    for i in range(1, n - 1):
        for j in range(i + 1, n - 1):
            new_locs = list(locs)
            new_locs[i], new_locs[j] = new_locs[j], new_locs[i]
            move = Move(operator="swap",
                        key=frozenset({locs[i].id, locs[j].id}))
            yield Route(locations=new_locs), move


def two_opt_neighbors(route: Route) -> Iterator[Tuple[Route, Move]]:
   
    locs = route.locations
    n = len(locs)
    for i in range(1, n - 2):
        for j in range(i + 1, n - 1):
            new_locs = locs[:i] + locs[i:j + 1][::-1] + locs[j + 1:]
           
            move = Move(operator="2opt",
                        key=frozenset({locs[i].id, locs[j].id}))
            yield Route(locations=new_locs), move


def insertion_neighbors(route: Route) -> Iterator[Tuple[Route, Move]]:
    
    locs = route.locations
    n = len(locs)
    for i in range(1, n - 1):
        stop = locs[i]
        without = locs[:i] + locs[i + 1:]
        
        for j in range(1, len(without)):
            if j == i:
                continue  # aynı yere koymak no-op
            new_locs = without[:j] + [stop] + without[j:]
            move = Move(operator="insertion",
                        key=frozenset({stop.id}))
            yield Route(locations=new_locs), move


def all_neighbors(route: Route) -> Iterator[Tuple[Route, Move]]:
    
    yield from swap_neighbors(route)
    yield from two_opt_neighbors(route)
    yield from insertion_neighbors(route)
