from fastapi import APIRouter, HTTPException

from database.db import supabase_client
from models.schemas import Booking, BookingCreate, StatusUpdate
from services.notification_service import booking_confirmation

router = APIRouter()


def _get_driver_details(order_id: str):
    if not supabase_client:
        return None, None, None
    try:
        # Find bundle_id for this order
        bo_res = supabase_client.table("bundle_orders").select("bundle_id").eq("order_id", order_id).execute()
        if not bo_res.data:
            return None, None, None
        
        bundle_id = bo_res.data[0]["bundle_id"]
        
        # Find accepted bid for this bundle
        bid_res = supabase_client.table("bids").select("driver_name, vehicle, driver_id").eq("bundle_id", bundle_id).eq("status", "Accepted").execute()
        if not bid_res.data:
            return None, None, None
            
        bid = bid_res.data[0]
        driver_name = bid.get("driver_name")
        vehicle_number = bid.get("vehicle")
        driver_phone = None
        
        if bid.get("driver_id"):
            driver_res = supabase_client.table("drivers").select("vehicle_number, user_id").eq("id", bid["driver_id"]).execute()
            if driver_res.data:
                drv = driver_res.data[0]
                if drv.get("vehicle_number"):
                    vehicle_number = drv["vehicle_number"]
                
                user_res = supabase_client.table("users").select("phone").eq("id", drv["user_id"]).execute()
                if user_res.data:
                    driver_phone = user_res.data[0]["phone"]
                    
        return driver_name, driver_phone, vehicle_number
    except Exception as e:
        print(f"Error getting driver details for order {order_id}: {e}")
        return None, None, None


@router.get("", response_model=list[Booking])
def list_bookings():
    if not supabase_client:
        return []
    try:
        response = supabase_client.table("orders").select("*").order("created_at", desc=True).execute()
        bookings = []
        for row in response.data:
            drv_name, drv_phone, veh_num = _get_driver_details(row["id"])
            bookings.append(Booking(
                id=row["id"],
                farmer_name=row["farmer_name"],
                phone=row["phone"],
                village=row["village"],
                crop=row["crop"],
                weight_kg=row["weight_kg"],
                destination=row["destination"],
                status=row["status"],
                individual_cost=row["individual_cost"],
                shared_cost=row["shared_cost"],
                pickup_time=row["pickup_time"] or "Awaiting cluster",
                source=row.get("source", "Web Dashboard"),
                language=row.get("language", "en"),
                confidence=row.get("confidence", None),
                review_required=row.get("review_required", False),
                transcript=row.get("transcript", None),
                driver_name=drv_name,
                driver_phone=drv_phone,
                vehicle_number=veh_num
            ))
        return bookings
    except Exception as e:
        print(f"Error querying bookings from Supabase: {e}")
        return []


@router.post("", response_model=Booking)
def create_booking(payload: BookingCreate):
    if not supabase_client:
        return None
    try:
        # Fetch total count of bookings to generate ID
        count_response = supabase_client.table("orders").select("id", count="exact").execute()
        total_count = count_response.count if count_response.count is not None else 0
        booking_id = f"KB{1024 + total_count}"
        
        # Check if a user with this phone exists, otherwise create one
        user_response = supabase_client.table("users").select("id").eq("phone", payload.phone).execute()
        if user_response.data:
            farmer_id = user_response.data[0]["id"]
        else:
            new_user = {
                "name": payload.farmer_name,
                "phone": payload.phone,
                "village": payload.village,
                "role": "farmer"
            }
            ins_user = supabase_client.table("users").insert(new_user).execute()
            farmer_id = ins_user.data[0]["id"]
 
        booking_row = {
            "id": booking_id,
            "farmer_id": farmer_id,
            "farmer_name": payload.farmer_name,
            "phone": payload.phone,
            "village": payload.village,
            "crop": payload.crop,
            "weight_kg": payload.weight_kg,
            "destination": payload.destination,
            "status": "Pending",
            "individual_cost": round(payload.weight_kg * 8),
            "shared_cost": round(payload.weight_kg * 3.5),
            "pickup_time": "Awaiting cluster",
            "source": "Web Dashboard",
            "language": "en",
            "confidence": None,
            "review_required": False
        }
        
        insert_response = supabase_client.table("orders").insert(booking_row).execute()
        # Trigger notification
        booking_confirmation(payload, booking_id)
        
        row = insert_response.data[0]
        drv_name, drv_phone, veh_num = _get_driver_details(row["id"])
        return Booking(
            id=row["id"],
            farmer_name=row["farmer_name"],
            phone=row["phone"],
            village=row["village"],
            crop=row["crop"],
            weight_kg=row["weight_kg"],
            destination=row["destination"],
            status=row["status"],
            individual_cost=row["individual_cost"],
            shared_cost=row["shared_cost"],
            pickup_time=row["pickup_time"] or "Awaiting cluster",
            source=row.get("source", "Web Dashboard"),
            language=row.get("language", "en"),
            confidence=row.get("confidence", None),
            review_required=row.get("review_required", False),
            transcript=row.get("transcript", None),
            driver_name=drv_name,
            driver_phone=drv_phone,
            vehicle_number=veh_num
        )
    except Exception as e:
        print(f"Error creating booking in Supabase: {e}")
        return None


@router.put("/{booking_id}", response_model=Booking)
def update_booking(booking_id: str, payload: BookingCreate):
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database client not configured")
    try:
        # Check if booking exists
        existing = supabase_client.table("orders").select("*").eq("id", booking_id).execute()
        if not existing.data:
            raise HTTPException(status_code=404, detail="Booking not found")
            
        # Recalculate costs based on new weight
        individual_cost = round(payload.weight_kg * 8)
        shared_cost = round(payload.weight_kg * 3.5)
        
        update_data = {
            "farmer_name": payload.farmer_name,
            "phone": payload.phone,
            "village": payload.village,
            "crop": payload.crop,
            "weight_kg": payload.weight_kg,
            "destination": payload.destination,
            "individual_cost": individual_cost,
            "shared_cost": shared_cost,
            "review_required": False
        }
        
        response = supabase_client.table("orders").update(update_data).eq("id", booking_id).execute()
        if not response.data:
            raise HTTPException(status_code=400, detail="Failed to update booking")
            
        row = response.data[0]
        drv_name, drv_phone, veh_num = _get_driver_details(row["id"])
        return Booking(
            id=row["id"],
            farmer_name=row["farmer_name"],
            phone=row["phone"],
            village=row["village"],
            crop=row["crop"],
            weight_kg=row["weight_kg"],
            destination=row["destination"],
            status=row["status"],
            individual_cost=row["individual_cost"],
            shared_cost=row["shared_cost"],
            pickup_time=row["pickup_time"] or "Awaiting cluster",
            source=row.get("source", "Web Dashboard"),
            language=row.get("language", "en"),
            confidence=row.get("confidence", None),
            review_required=row.get("review_required", False),
            transcript=row.get("transcript", None),
            driver_name=drv_name,
            driver_phone=drv_phone,
            vehicle_number=veh_num
        )
    except Exception as e:
        print(f"Error updating booking: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{booking_id}/status", response_model=Booking)
def update_booking_status(booking_id: str, payload: StatusUpdate):
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database client not configured")
    try:
        response = supabase_client.table("orders").update({"status": payload.status}).eq("id", booking_id).execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="Booking not found")
        row = response.data[0]
        drv_name, drv_phone, veh_num = _get_driver_details(row["id"])
        return Booking(
            id=row["id"],
            farmer_name=row["farmer_name"],
            phone=row["phone"],
            village=row["village"],
            crop=row["crop"],
            weight_kg=row["weight_kg"],
            destination=row["destination"],
            status=row["status"],
            individual_cost=row["individual_cost"],
            shared_cost=row["shared_cost"],
            pickup_time=row["pickup_time"] or "Awaiting cluster",
            source=row.get("source", "Web Dashboard"),
            language=row.get("language", "en"),
            confidence=row.get("confidence", None),
            review_required=row.get("review_required", False),
            transcript=row.get("transcript", None),
            driver_name=drv_name,
            driver_phone=drv_phone,
            vehicle_number=veh_num
        )
    except Exception as e:
        print(f"Error updating booking status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{booking_id}/reorder")
def request_reorder(booking_id: str, farmer_name: str | None = None, phone: str | None = None):
    from services.sms_service import sms_service
    from database.seed_data import BOOKINGS
    
    # 1. Resolve farmer details
    resolved_farmer_name = farmer_name
    resolved_phone = phone
    found = False
    
    if supabase_client:
        try:
            res = supabase_client.table("orders").select("*").eq("id", booking_id).execute()
            if res.data:
                booking = res.data[0]
                if not resolved_farmer_name:
                    resolved_farmer_name = booking.get("farmer_name")
                if not resolved_phone:
                    resolved_phone = booking.get("phone")
                found = True
        except Exception as e:
            print(f"Error fetching booking for reorder: {e}")
            
    if not found or not resolved_phone:
        # Fallback to local memory (BOOKINGS seed list)
        for b in BOOKINGS:
            if b.get("id") == booking_id:
                if not resolved_farmer_name:
                    resolved_farmer_name = b.get("farmer_name")
                if not resolved_phone:
                    resolved_phone = b.get("phone")
                found = True
                break
                
    if not resolved_phone:
        raise HTTPException(status_code=404, detail="Booking or phone number not found")
        
    if not resolved_farmer_name:
        resolved_farmer_name = "Farmer"
        
    # 2. Send SMS notification
    sms_sent = sms_service.send_reorder_request_sms(resolved_farmer_name, resolved_phone, booking_id)
    
    # 3. Update the booking status to "Cancelled" and review_required to False
    if supabase_client:
        try:
            supabase_client.table("orders").update({
                "status": "Cancelled",
                "review_required": False
            }).eq("id", booking_id).execute()
        except Exception as e:
            print(f"Error updating booking status for reorder: {e}")
    else:
        # Update local memory
        for b in BOOKINGS:
            if b.get("id") == booking_id:
                b["status"] = "Cancelled"
                b["review_required"] = False
                break
                
    return {"success": sms_sent, "message": "Re-order request sent and order cancelled"}



