# Load libraries
from pydantic import BaseModel


class WizardStatusResponse(BaseModel):
    complete: bool


class WizardCompleteRequest(BaseModel):
    admin_username: str
    admin_password: str
    property_name: str
    property_type: str
    currency: str
    selected_store_ids: list[int]
    selected_bill_type_ids: list[int]
    backup_location: str

