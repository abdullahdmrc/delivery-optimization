
# This file was created for initial testing purposes.




from core.models import Route
from core.distance import (
    build_distance_matrix,
    build_duration_matrix,
    traffic_multiplier,
)
from core.cost import CostWeights, evaluate_route
from core.neighborhood import nearest_neighbor_route
from core.tabu_search import tabu_search
from data.izmir_locations import (
    DEPOT,
    DELIVERY_POINTS,
    ALL_LOCATIONS,
    DEFAULT_VEHICLE,
)


def divider(title: str = "") -> None:
    print("\n" + "=" * 72)
    if title:
        print(title)
        print("=" * 72)


def fmt_seq(route: Route) -> str:
    
    return " -> ".join(loc.name.split()[0] if " " in loc.name else loc.name
                       for loc in route.locations)


def print_route_metrics(label: str, r: Route) -> None:
    print(f"  {label:<22} cost={r.cost:>8.2f}  "
          f"dist={r.distance_km:>6.2f}km  "
          f"dur={r.duration_min:>6.1f}min  "
          f"fuel={r.fuel_liters:>5.2f}L")


def main() -> None:
    divider("FAZ 1 SONU — TABU SEARCH FULL PIPELINE")

    
    distance_matrix = build_distance_matrix(ALL_LOCATIONS)
    duration_matrix = build_duration_matrix(distance_matrix,
                                            traffic_mult=traffic_multiplier(8))
    vehicle = DEFAULT_VEHICLE
    weights = CostWeights()

   
    naive = Route(locations=[DEPOT] + DELIVERY_POINTS + [DEPOT])
    evaluate_route(naive, distance_matrix, duration_matrix, vehicle, weights)

   
    nn = nearest_neighbor_route(DEPOT, DELIVERY_POINTS, distance_matrix)
    evaluate_route(nn, distance_matrix, duration_matrix, vehicle, weights)

    
    print("\n[Tabu Search çalışıyor...]\n")
    result = tabu_search(
        initial_route=nn,
        distance_matrix=distance_matrix,
        duration_matrix=duration_matrix,
        vehicle=vehicle,
        weights=weights,
        max_iterations=200,
        tabu_tenure=7,           
        no_improvement_limit=50,
        verbose=False,           
    )

    divider("Sonuç karşılaştırması")
    print_route_metrics("Naive (id sırası)", naive)
    print_route_metrics("Nearest-Neighbor",  nn)
    print_route_metrics("Tabu Search",       result.best_route)

    print(f"\n  Naive -> NN          : %{(1 - nn.cost/naive.cost)*100:>5.1f} iyileşme")
    print(f"  NN -> Tabu Search    : %{(1 - result.best_route.cost/nn.cost)*100:>5.1f} iyileşme")
    print(f"  Naive -> Tabu Search : %{(1 - result.best_route.cost/naive.cost)*100:>5.1f} TOPLAM iyileşme")
    print(f"\n  Çalıştırılan iterasyon: {result.iterations_run}")
    print(f"  Durma nedeni          : {result.stopped_reason}")

    divider("Final rota (Tabu Search'ün önerisi)")
    for i, loc in enumerate(result.best_route.locations):
        marker = "[DEPO]" if i == 0 or i == len(result.best_route.locations) - 1 else f"[{i:>2}]"
        print(f"  {marker}  {loc.name}  ({loc.lat:.4f}, {loc.lon:.4f})  "
              f"talep={loc.demand:.1f}kg")

    divider("Tabu Search'ün davranışı (örnek iterasyonlar)")

    
    uphill_iters = [e for e in result.log if e.was_uphill]
    aspiration_iters = [e for e in result.log if e.used_aspiration]
    improving_iters = [e for e in result.log if e.iteration > 0
                       and e.best_cost < result.log[e.iteration - 1].best_cost]

    print(f"  Toplam iterasyon                 : {len(result.log)}")
    print(f"  Yokuş çıkılan iterasyon (uphill) : {len(uphill_iters)}  "
          f"<- bunlar greedy'nin yapamayacağı hareketler")
    print(f"  Aspirasyon ile yapılan hareket   : {len(aspiration_iters)}")
    print(f"  Best'in iyileştiği iterasyonlar  : {len(improving_iters)}")

    sample_indices = set()
    sample_indices.update(range(min(5, len(result.log))))
    sample_indices.update(range(max(0, len(result.log) - 5), len(result.log)))
    if uphill_iters:
        sample_indices.add(uphill_iters[0].iteration)
    sample_indices = sorted(sample_indices)

    print(f"\n  {'iter':>4} {'current':>9} {'best':>9} {'tip':<14} hareket")
    print("  " + "-" * 70)
    prev_idx = -1
    for idx in sample_indices:
        if prev_idx != -1 and idx > prev_idx + 1:
            print(f"  {'...':>4}")
        e = result.log[idx]
        tag = ""
        if e.used_aspiration: tag = "[ASPIRATION]"
        elif e.was_uphill:    tag = "[UPHILL]"
        print(f"  {e.iteration:>4} {e.current_cost:>9.2f} {e.best_cost:>9.2f} "
              f"{tag:<14} {e.move}")
        prev_idx = idx

    divider("✓ Faz 1 TAMAM. Algoritma çekirdeği çalışıyor. Sıradaki: Faz 2 (FastAPI + Google API).")


if __name__ == "__main__":
    main()
