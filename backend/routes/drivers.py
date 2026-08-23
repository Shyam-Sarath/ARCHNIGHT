from fastapi import APIRouter, HTTPException

from database.db import supabase_client
from models.schemas import Driver, DriverUpdate

router = APIRouter()


@router.get("", response_model=list[Driver])
def list_drivers():
    if not supabase_client:
        return []
    try:
        response = supabase_client.table("drivers").select("*, users(name, phone)").execute()
        drivers = []
        for row in response.data:
            user_info = row.get("users", {}) or {}
            drivers.append(Driver(
                id=str(row["id"]),
                name=user_info.get("name", "Unknown Driver"),
                phone=user_info.get("phone", ""),
                vehicle_number=row["vehicle_number"],
                vehicle_type=row["vehicle_type"],
                license_number=row["license_number"],
                reliability_score=row["reliability_score"]
            ))
        return drivers
    except Exception as e:
        print(f"Error querying drivers from Supabase: {e}")
        return []


@router.put("/{user_id}", response_model=Driver)
def update_driver_profile(user_id: str, payload: DriverUpdate):
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database client not configured")
    try:
        # Update users table
        user_res = supabase_client.table("users").update({
            "name": payload.name,
            "phone": payload.phone
        }).eq("id", user_id).execute()
        
        if not user_res.data:
            raise HTTPException(status_code=404, detail="User not found")
            
        # Update drivers table
        driver_res = supabase_client.table("drivers").update({
            "vehicle_number": payload.vehicle_number,
            "vehicle_type": payload.vehicle_type,
            "license_number": payload.license_number
        }).eq("user_id", user_id).execute()
        
        if not driver_res.data:
            # If driver entry doesn't exist, create it
            driver_res = supabase_client.table("drivers").insert({
                "user_id": user_id,
                "vehicle_number": payload.vehicle_number,
                "vehicle_type": payload.vehicle_type,
                "license_number": payload.license_number,
                "reliability_score": 90
            }).execute()
            
        row = driver_res.data[0]
        return Driver(
            id=str(row["id"]),
            name=payload.name,
            phone=payload.phone,
            vehicle_number=row["vehicle_number"],
            vehicle_type=row["vehicle_type"],
            license_number=row["license_number"],
            reliability_score=row["reliability_score"]
        )
    except Exception as e:
        print(f"Error updating driver profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))


