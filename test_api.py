
# This file was created for initial testing purposes.



import json

from fastapi.testclient import TestClient

from server import app
from data.izmir_locations import DEPOT, DELIVERY_POINTS


client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200, r.text
    print(f"  GET /health  ->  {r.status_code}  {r.json()}")


def test_optimize_haversine():
    body = {
        "depot": {"name": DEPOT.name, "lat": DEPOT.lat, "lon": DEPOT.lon, "demand": 0.0},
        "delivery_points": [
            {"name": p.name, "lat": p.lat, "lon": p.lon, "demand": p.demand}
            for p in DELIVERY_POINTS
        ],
        "provider": "haversine",
        "traffic_hour": 8,
       
    }

    r = client.post("/optimize", json=body)
    assert r.status_code == 200, r.text
    data = r.json()

    print(f"  POST /optimize  ->  {r.status_code}")
    print(f"  provider_used  : {data['provider_used']}")
    print(f"  iterations_run : {data['iterations_run']}")
    print(f"  stopped_reason : {data['stopped_reason']}")
    print(f"\n  Strateji karşılaştırması:")
    print(f"  {'strateji':<20} {'cost':>10} {'dist(km)':>10} {'dur(dk)':>10} {'fuel(L)':>10}")
    print("  " + "-" * 64)
    for s in data["comparison"]:
        m = s["metrics"]
        print(f"  {s['strategy']:<20} "
              f"{m['cost']:>10.2f} {m['distance_km']:>10.2f} "
              f"{m['duration_min']:>10.1f} {m['fuel_liters']:>10.2f}")

    print(f"\n  Optimum rota (Tabu Search):")
    for i, loc in enumerate(data["optimized_route"]):
        print(f"    {i:>2}. {loc['name']}")

    
    tabu_metrics = next(s for s in data["comparison"] if s["strategy"] == "tabu_search")
    expected_cost = 436.51
    actual_cost = tabu_metrics["metrics"]["cost"]
    assert abs(actual_cost - expected_cost) < 0.01, \
        f"API sonucu Faz 1 ile eşleşmiyor: {actual_cost} vs {expected_cost}"
    print(f"\n  ✓ API sonucu Faz 1 main.py ile TIPATIP eşleşiyor (cost={actual_cost:.2f})")


if __name__ == "__main__":
    print("=" * 72)
    print("FAZ 2 — API ENDPOINT TESTLERİ")
    print("=" * 72)
    print("\n[1] /health")
    test_health()
    print("\n[2] /optimize  (provider='haversine', traffic_hour=8)")
    test_optimize_haversine()
    print("\n" + "=" * 72)
    print("✓ Tüm testler geçti. API katmanı algoritmaya hiç dokunmadan "
          "çalışıyor.")
    print("=" * 72)
