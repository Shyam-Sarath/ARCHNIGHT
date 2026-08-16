from database.db import supabase_client
from models.schemas import BidCreate


def list_bids() -> list[dict]:
    if not supabase_client:
        return []
    try:
        response = supabase_client.table("bids").select("*").execute()
        bids = []
        for row in response.data:
            bids.append({
                "id": row["id"],
                "driver_name": row["driver_name"],
                "vehicle": row["vehicle"],
                "amount": row["amount"],
                "reliability_score": row["reliability_score"],
                "status": row["status"]
            })
        return sorted(bids, key=lambda bid: (int(bid["amount"]), -int(bid["reliability_score"])))
    except Exception as e:
        print(f"Error listing bids: {e}")
        return []


def create_bid(payload: BidCreate) -> dict:
    if not supabase_client:
        return {}
    try:
        count_res = supabase_client.table("bids").select("id", count="exact").execute()
        count = count_res.count if count_res.count is not None else 0
        bid_id = f"B{801 + count}"
        
        bid_row = {
            "id": bid_id,
            "driver_name": payload.driver_name,
            "vehicle": payload.vehicle,
            "amount": payload.amount,
            "reliability_score": payload.reliability_score,
            "status": "Open"
        }
        
        insert_res = supabase_client.table("bids").insert(bid_row).execute()
        return insert_res.data[0]
    except Exception as e:
        print(f"Error creating bid: {e}")
        return {}


def accept_bid_service(bid_id: str) -> dict:
    if not supabase_client:
        return {}
    try:
        # Get the bid details to find the bundle_id
        bid_res = supabase_client.table("bids").select("*").eq("id", bid_id).execute()
        if not bid_res.data:
            return {}
        bid_data = bid_res.data[0]
        bundle_id = bid_data.get("bundle_id")
        
        # 1. Reset all other bids for this bundle to 'Open'
        if bundle_id:
            supabase_client.table("bids").update({"status": "Open"}).eq("bundle_id", bundle_id).execute()
            
        # 2. Mark this bid as 'Accepted'
        update_res = supabase_client.table("bids").update({"status": "Accepted"}).eq("id", bid_id).execute()
        
        # 3. Update status of all orders/bookings in this bundle to 'Driver Assigned'
        if bundle_id:
            bo_res = supabase_client.table("bundle_orders").select("order_id").eq("bundle_id", bundle_id).execute()
            if bo_res.data:
                order_ids = [row["order_id"] for row in bo_res.data]
                for order_id in order_ids:
                    supabase_client.table("orders").update({"status": "Driver Assigned"}).eq("id", order_id).execute()
                
        if update_res.data:
            return update_res.data[0]
        bid_data["status"] = "Accepted"
        return bid_data
    except Exception as e:
        print(f"Error accepting bid: {e}")
        return {}



