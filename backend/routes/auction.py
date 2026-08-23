from fastapi import APIRouter, HTTPException

from models.schemas import Bid, BidCreate
from services.auction_service import create_bid, list_bids, accept_bid_service

router = APIRouter()


@router.get("/bids", response_model=list[Bid])
def bids():
    return list_bids()


@router.post("/bids", response_model=Bid)
def submit_bid(payload: BidCreate):
    return create_bid(payload)


@router.post("/bids/{bid_id}/accept", response_model=Bid)
def accept_bid(bid_id: str):
    res = accept_bid_service(bid_id)
    if not res:
        raise HTTPException(status_code=404, detail="Bid not found or could not be accepted")
    return res



