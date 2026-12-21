import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { type AxiosError } from "axios";

import api from "../../api/client";
import { useToast } from "../../hooks/useToast";
import type { BillTypeResponse, StoreResponse } from "../../types/api";
import AdminAccount from "./AdminAccount";
import PropertySetup from "./PropertySetup";
import CurrencySelect from "./CurrencySelect";
import StoreSelect from "./StoreSelect";
import BillTypeSelect from "./BillTypeSelect";
import BackupConfig from "./BackupConfig";
import Summary from "./Summary";

export interface WizardData {
  admin_username: string;
  admin_password: string;
  property_name: string;
  property_type: string;
  currency: string;
  selected_store_ids: number[];
  selected_bill_type_ids: number[];
  backup_location: string;
}

const STEPS = [
  "Admin Account",
  "Property",
  "Currency",
  "Stores",
  "Bill Types",
  "Backup",
  "Summary",
];

export default function WizardLayout() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [data, setData] = useState<WizardData>({
    admin_username: "",
    admin_password: "",
    property_name: "",
    property_type: "house",
    currency: "GBP",
    selected_store_ids: [],
    selected_bill_type_ids: [],
    backup_location: "/data/backups",
  });

  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [billTypes, setBillTypes] = useState<BillTypeResponse[]>([]);

  useEffect(() => {
    Promise.all([
      api.get("/wizard/status"),
      api.get<StoreResponse[]>("/wizard/stores"),
      api.get<BillTypeResponse[]>("/wizard/bill-types"),
    ])
      .then(([statusRes, storesRes, billTypesRes]) => {

        if (statusRes.data.complete) {
          navigate("/login");
          return;
        }

        setStores(storesRes.data);
        setBillTypes(billTypesRes.data);
        setData((prev) => ({
          ...prev,
          selected_store_ids: storesRes.data.map((s) => s.id),
        }));
      })
      .catch(() => {
        setError("Failed to load setup data");
        addToast("Failed to load setup data", "error");
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const update = (fields: Partial<WizardData>) => setData((prev) => ({ ...prev, ...fields }));
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    setSubmitting(true);
    setError("");

    try {
      await api.post("/wizard/complete", data);
      const { data: loginData } = await api.post("/auth/login", {
        username: data.admin_username,
        password: data.admin_password,
      });
      localStorage.setItem("access_token", loginData.access_token);
      localStorage.setItem("refresh_token", loginData.refresh_token);
      window.location.href = "/";
    }

    catch (err) {
      const message = (err as AxiosError<{ detail?: string }>).response?.data?.detail || "Setup failed";
      setError(message);
      addToast(message, "error");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-500 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  const stepComponents = [
    <AdminAccount key="admin" data={data} update={update} />,
    <PropertySetup key="property" data={data} update={update} />,
    <CurrencySelect key="currency" data={data} update={update} />,
    <StoreSelect key="stores" data={data} update={update} stores={stores} />,
    <BillTypeSelect key="bills" data={data} update={update} billTypes={billTypes} />,
    <BackupConfig key="backup" data={data} update={update} />,
    <Summary key="summary" data={data} stores={stores} billTypes={billTypes} />,
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center mb-2">
          <img src="/icon.png" alt="" className="w-14 h-14 mb-2" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Setup Wizard
          </h1>
        </div>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-8">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>

        <div className="flex gap-1 mb-6">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`flex-1 h-1.5 rounded-full ${
                i <= step ? "bg-indigo-600" : "bg-gray-200 dark:bg-gray-700"
              }`}
            />
          ))}
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          {error && (
            <div className="mb-4 p-3 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg">
              {error}
            </div>
          )}

          {stepComponents[step]}

          <div className="flex justify-between mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
            <button
              onClick={prev}
              disabled={step === 0}
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:invisible transition-colors"
            >
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                onClick={next}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={submit}
                disabled={submitting}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? "Setting up..." : "Complete Setup"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
