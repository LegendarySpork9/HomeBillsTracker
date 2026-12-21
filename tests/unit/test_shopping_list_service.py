# Load libraries
from decimal import Decimal
from unittest.mock import MagicMock

import pytest

from backend.models.shopping_list import ShoppingList
from backend.models.shopping_list_item import ShoppingListItem
from backend.services.shopping_list_service import (
    VALID_TRANSITIONS,
    calculate_estimated_total,
    transition_status,
)


class TestTransitionStatus:
    def test_valid_transitions(self):
        for from_status, to_status in VALID_TRANSITIONS.items():
            sl = MagicMock(spec=ShoppingList)
            sl.status = from_status
            sl.id = 1
            transition_status(sl, to_status, user_id=1)
            assert sl.status == to_status

    def test_invalid_transition_draft_to_purchased(self):
        sl = MagicMock(spec=ShoppingList)
        sl.status = "draft"
        sl.id = 1

        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            transition_status(sl, "purchased", user_id=1)
        assert exc_info.value.status_code == 422

    def test_invalid_transition_active_to_archived(self):
        sl = MagicMock(spec=ShoppingList)
        sl.status = "active"
        sl.id = 1

        from fastapi import HTTPException
        with pytest.raises(HTTPException):
            transition_status(sl, "archived", user_id=1)

    def test_sets_last_modified_by(self):
        sl = MagicMock(spec=ShoppingList)
        sl.status = "draft"
        sl.id = 1
        transition_status(sl, "active", user_id=42)
        assert sl.last_modified_by == 42


class TestCalculateEstimatedTotal:
    def test_with_prices(self):
        items = [
            MagicMock(estimated_price=Decimal("1.50")),
            MagicMock(estimated_price=Decimal("2.00")),
        ]
        assert calculate_estimated_total(items) == Decimal("3.50")

    def test_with_no_prices(self):
        items = [
            MagicMock(estimated_price=None),
            MagicMock(estimated_price=None),
        ]
        assert calculate_estimated_total(items) is None

    def test_with_mixed_prices(self):
        items = [
            MagicMock(estimated_price=Decimal("1.50")),
            MagicMock(estimated_price=None),
        ]
        assert calculate_estimated_total(items) == Decimal("1.50")

    def test_empty_list(self):
        assert calculate_estimated_total([]) is None
