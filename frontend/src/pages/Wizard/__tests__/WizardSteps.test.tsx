import { render, screen, fireEvent } from "@testing-library/react";
import AdminAccount from "../AdminAccount";
import PropertySetup from "../PropertySetup";
import CurrencySelect from "../CurrencySelect";
import StoreSelect from "../StoreSelect";
import BillTypeSelect from "../BillTypeSelect";
import BackupConfig from "../BackupConfig";
import Summary from "../Summary";

const baseData = {
  admin_username: "",
  admin_password: "",
  property_name: "",
  property_type: "house",
  currency: "GBP",
  selected_store_ids: [] as number[],
  selected_bill_type_ids: [] as number[],
  backup_location: "/data/backups",
};

const stores = [
  { id: 1, name: "ASDA", is_preseeded: true },
  { id: 2, name: "Tesco", is_preseeded: true },
];

const billTypes = [
  { id: 1, name: "Electricity", slug: "electricity" },
  { id: 2, name: "Gas", slug: "gas" },
];

describe("AdminAccount", () => {
  it("renders username and password fields", () => {
    render(<AdminAccount data={baseData} update={vi.fn()} />);
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("calls update on input change", () => {
    const update = vi.fn();
    render(<AdminAccount data={baseData} update={update} />);
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
    expect(update).toHaveBeenCalledWith({ admin_username: "admin" });
  });
});

describe("PropertySetup", () => {
  it("renders property name and type fields", () => {
    render(<PropertySetup data={baseData} update={vi.fn()} />);
    expect(screen.getByLabelText("Property Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Property Type")).toBeInTheDocument();
  });
});

describe("CurrencySelect", () => {
  it("renders currency options", () => {
    render(<CurrencySelect data={baseData} update={vi.fn()} />);
    expect(screen.getByText("British Pound (GBP)")).toBeInTheDocument();
    expect(screen.getByText("US Dollar (USD)")).toBeInTheDocument();
  });

  it("calls update on selection", () => {
    const update = vi.fn();
    render(<CurrencySelect data={baseData} update={update} />);
    fireEvent.click(screen.getByText("US Dollar (USD)"));
    expect(update).toHaveBeenCalledWith({ currency: "USD" });
  });
});

describe("StoreSelect", () => {
  it("renders store chips", () => {
    render(<StoreSelect data={baseData} update={vi.fn()} stores={stores} />);
    expect(screen.getByText("ASDA")).toBeInTheDocument();
    expect(screen.getByText("Tesco")).toBeInTheDocument();
  });

  it("toggles store selection", () => {
    const update = vi.fn();
    render(<StoreSelect data={baseData} update={update} stores={stores} />);
    fireEvent.click(screen.getByText("ASDA"));
    expect(update).toHaveBeenCalledWith({ selected_store_ids: [1] });
  });
});

describe("BillTypeSelect", () => {
  it("renders bill type chips", () => {
    render(<BillTypeSelect data={baseData} update={vi.fn()} billTypes={billTypes} />);
    expect(screen.getByText("Electricity")).toBeInTheDocument();
    expect(screen.getByText("Gas")).toBeInTheDocument();
  });

  it("toggles bill type selection", () => {
    const update = vi.fn();
    render(<BillTypeSelect data={baseData} update={update} billTypes={billTypes} />);
    fireEvent.click(screen.getByText("Gas"));
    expect(update).toHaveBeenCalledWith({ selected_bill_type_ids: [2] });
  });
});

describe("BackupConfig", () => {
  it("renders backup location input", () => {
    render(<BackupConfig data={baseData} update={vi.fn()} />);
    expect(screen.getByLabelText("Backup Location")).toBeInTheDocument();
    expect(screen.getByDisplayValue("/data/backups")).toBeInTheDocument();
  });
});

describe("Summary", () => {
  it("renders all choices", () => {
    const data = {
      ...baseData,
      admin_username: "myadmin",
      property_name: "My House",
      property_type: "house",
      currency: "GBP",
      selected_store_ids: [1],
      selected_bill_type_ids: [1],
      backup_location: "/data/backups",
    };
    render(<Summary data={data} stores={stores} billTypes={billTypes} />);
    expect(screen.getByText("myadmin")).toBeInTheDocument();
    expect(screen.getByText("My House (house)")).toBeInTheDocument();
    expect(screen.getByText("GBP")).toBeInTheDocument();
    expect(screen.getByText("ASDA")).toBeInTheDocument();
    expect(screen.getByText("Electricity")).toBeInTheDocument();
    expect(screen.getByText("/data/backups")).toBeInTheDocument();
  });
});
