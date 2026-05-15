

from core.models import Location, Vehicle



DEPOT = Location(
    id=0,
    name="Ana Depo - Çiğli",
    lat=38.4985,
    lon=27.0567,
    demand=0.0,  
)

DELIVERY_POINTS = [
    Location(1,  "Konak Pier",            38.4192, 27.1287, demand=15.0),
    Location(2,  "Bornova Merkez",        38.4684, 27.2122, demand=22.5),
    Location(3,  "Karşıyaka Çarşı",       38.4593, 27.1147, demand=8.0),
    Location(4,  "Buca Hasanağa",         38.3895, 27.1747, demand=18.0),
    Location(5,  "Bayraklı İskele",       38.4621, 27.1573, demand=12.0),
    Location(6,  "Gaziemir Aktepe",       38.3197, 27.1418, demand=25.0),
    Location(7,  "Karabağlar Üçkuyular",  38.3823, 27.0843, demand=10.5),
    Location(8,  "Narlıdere Limanreis",   38.3960, 27.0152, demand=14.0),
    Location(9,  "Balçova Onur",          38.3870, 27.0492, demand=9.5),
    Location(10, "Alsancak Kıbrıs Şhd.",  38.4356, 27.1418, demand=20.0),
]


ALL_LOCATIONS = [DEPOT] + DELIVERY_POINTS


DEFAULT_VEHICLE = Vehicle(
    capacity=200.0,                # kg
    base_fuel_consumption=9.0,     # L/100km 
    load_fuel_factor=0.05,         
)
