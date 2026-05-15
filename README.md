# 🚚 Cargo Route Optimization in İzmir via Tabu Search

![React](https://img.shields.io/badge/React-18.0-blue?style=for-the-badge&logo=react)
![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)
![Python](https://img.shields.io/badge/Python-3.10+-yellow?style=for-the-badge&logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet)

A web-based decision support system designed to optimize delivery routes for cargo vehicles in the complex metropolitan area of İzmir. Unlike traditional static routing tools, this system dynamically considers distance, time, fuel consumption, vehicle capacity, and real-time traffic data using the **Tabu Search** metaheuristic algorithm.

## 📖 About The Project

Logistics companies often rely on manual or static route planning, leading to wasted fuel, increased costs, and delayed deliveries due to unpredictable urban traffic. This project solves the Vehicle Routing Problem (VRP) by providing a dynamic, multi-criteria optimization engine. 

It evaluates millions of possible route combinations using the Tabu Search algorithm to find the global optimum, preventing the system from getting stuck in local minima. Built with a decoupled architecture, the algorithm core runs in pure Python, seamlessly integrated with a modern React SPA and multiple external mapping APIs.

### 🎯 Key Features

* **Multi-Criteria Optimization:** The cost function calculates the best route by balancing distance (km), travel time (min), fuel consumption (L), and capacity penalties.
* **Live Simulation & Snapshot Re-optimization:** Simulates the vehicle's journey (up to 200x speed). It can take snapshots at user-defined intervals to re-optimize the remaining route based on sudden traffic or condition changes.
* **Dynamic Refueling:** Monitors vehicle fuel levels. If fuel drops below a threshold, it queries the Overpass API to find the nearest gas station and dynamically adds it to the route.
* **Multi-Trip Support:** Automatically splits deliveries into multiple trips if the total cargo demand exceeds the vehicle's maximum capacity.
* **Interchangeable Distance Providers (Strategy Pattern):** Easily switch between **Haversine** (offline/testing), **OSRM** (default, real road data), and **Google Distance Matrix API** (real-time traffic) without changing the core business logic.
* **3-Strategy Comparison:** Compares Naive (input order), Nearest-Neighbor, and Tabu Search results side-by-side.
* **Dedicated Driver View:** A simplified interface tailored for drivers, showing the next stop, remaining load, and a clean navigation sequence.

## 🏗️ System Architecture

The project follows a horizontally scalable, 3-tier architecture:

1.  **Frontend (Presentation):** Component-based React SPA utilizing Leaflet for map rendering without heavy API key dependencies.
2.  **Backend (Application):** FastAPI layer using Pydantic for strict data validation (DTOs).
3.  **Algorithm Core:** The Tabu Search engine is written in **pure Python**, completely decoupled from the web framework, ensuring high testability and clean architecture.

## 💻 Tech Stack

* **Frontend:** React 18, Vite, React-Leaflet
* **Backend:** Python 3, FastAPI, Pydantic
* **External APIs:** OSRM API (Routing), Nominatim (Geocoding), Overpass API (Gas Stations), Google Distance Matrix API (Live Traffic)

## 🚀 Getting Started

### Prerequisites
* Node.js (v16+)
* Python (v3.10+)

### Installation

1. Clone the repository
   ```bash
   git clone [https://github.com/](https://github.com/)[YOUR-USERNAME]/[YOUR-REPO-NAME].git
Setup the Backend

Bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
Setup the Frontend

Bash
cd ../frontend
npm install
npm run dev
(Optional) To use live traffic data, add your Google Maps API key to the backend environment variables.

🧠 Algorithm Highlights: Tabu Search
The core optimization engine utilizes a memory-based Tabu Search algorithm to escape local optima:

Neighborhood Operators: Employs Swap, 2-opt (crucial for untangling crossed paths), and Insertion operators to explore the solution space.

Tabu List & Tenure: Prevents endless loops by banning recently visited moves for a set number of iterations (default: 7).

Aspiration Criterion: Overrides the Tabu status if a forbidden move leads to a new all-time global best solution.


