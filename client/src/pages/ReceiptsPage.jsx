import { useEffect, useMemo, useRef, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  createReceipt,
  fetchCustomers,
  fetchEnrollments,
  fetchPayments,
  fetchReceipts,
  updateReceipt,
} from "../api";
import {
  Plus,
  Download,
  Eye,
  CheckCircle,
  AlertCircle,
  Edit3,
  Search,
} from "lucide-react";
import { formatCurrencyINR } from "../utils/formatting";

import logoImg from "../components/newlogo.png";

const STUDIO_NAME = "Bernard Dance Studio";
const STUDIO_PHONE = "79870 41409";
const STUDIO_ADDRESS =
  "3rd Floor, Balaji Medical, New Rajendra Nagar, Raipur, Chhattisgarh";

async function rasterizeReceiptLogo(px = 128) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = px;
        c.height = px;
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, px, px);
        ctx.drawImage(img, 0, 0, px, px);
        resolve(c.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = logoImg;
  });
}

const initialForm = {
  customerId: "",
  enrollmentId: "",
  paymentId: "",
  notes: "",
};

function ReceiptsPage() {
  const [customers, setCustomers] = useState([]);
  const [enrollments, setEnrollments] = useState([]);

  const [payments, setPayments] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [editNotes, setEditNotes] = useState("");
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterCourse, setFilterCourse] = useState("All");
  const [filterBatch, setFilterBatch] = useState("All");
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    loadReceiptData();
  }, []);

  const loadReceiptData = async () => {
    try {
      const [customersResult, enrollmentsResult, paymentsResult] =
        await Promise.allSettled([
          fetchCustomers(),
          fetchEnrollments(),
          fetchPayments(),
        ]);

      setCustomers(
        customersResult.status === "fulfilled" ? customersResult.value : [],
      );
      setEnrollments(
        enrollmentsResult.status === "fulfilled" ? enrollmentsResult.value : [],
      );
      setPayments(
        paymentsResult.status === "fulfilled" ? paymentsResult.value : [],
      );
      await refreshReceipts();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to load receipt data",
      );
      setMessageType("error");
    }
  };

  const refreshReceipts = async () => {
    const data = await fetchReceipts();
    setReceipts(data);
  };

  const handleReceipt = async (e) => {
    e.preventDefault();
    try {
      const saved = await createReceipt(form);
      setMessage("Receipt generated and saved successfully");
      setMessageType("success");
      setSelectedReceipt(saved);
      setForm(initialForm);

      // Ensure DOM/state for the preview is committed before PDF capture.
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      refreshReceipts();
      try {
        await generatePdf(saved);
      } catch (pdfErr) {
        console.error(pdfErr);
        setMessage("Receipt saved but PDF download failed.");
        setMessageType("error");
        setTimeout(() => setMessage(""), 4000);
        return;
      }
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not generate receipt");
      setMessageType("error");
    }
  };

  const handleUpdateReceipt = async () => {
    if (!editingReceipt) return;
    try {
      const updated = await updateReceipt(editingReceipt._id, {
        notes: editNotes,
      });
      setSelectedReceipt(updated);
      setReceipts((prev) =>
        prev.map((receipt) =>
          receipt._id === updated._id ? updated : receipt,
        ),
      );
      setEditingReceipt(null);
      setMessage("Receipt details updated successfully");
      setMessageType("success");
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to update receipt");
      setMessageType("error");
    }
  };

  const filteredReceipts = useMemo(() => {
    return receipts
      .filter((receipt) => {
        const searchString =
          `${receipt.receiptId} ${receipt.customer?.fullName || ""} ${receipt.enrollment?.courseName || ""} ${receipt.enrollment?.batch || ""}`.toLowerCase();
        if (filterText && !searchString.includes(filterText.toLowerCase()))
          return false;
        if (filterStatus !== "All" && receipt.payment?.status !== filterStatus)
          return false;
        if (
          filterCourse !== "All" &&
          receipt.enrollment?.courseName !== filterCourse
        )
          return false;
        if (filterBatch !== "All" && receipt.enrollment?.batch !== filterBatch)
          return false;
        return true;
      })
      .sort((a, b) => {
        return sortNewestFirst
          ? new Date(b.createdAt) - new Date(a.createdAt)
          : new Date(a.createdAt) - new Date(b.createdAt);
      });
  }, [
    receipts,
    filterText,
    filterStatus,
    filterCourse,
    filterBatch,
    sortNewestFirst,
  ]);

  const receiptPreviewRef = useRef(null);

  const generatePdf = async (receipt) => {
    const previewEl = receiptPreviewRef?.current;
    if (!previewEl) throw new Error("Receipt preview element not found");

    // Force a fresh React paint before capturing the DOM.
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

    // Tiny delay to ensure fonts/images/styles settle.
    await new Promise((r) => setTimeout(r, 25));

    const canvas = await html2canvas(previewEl, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");

    const doc = new jsPDF({ unit: "pt", format: "a4" });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Fit the captured preview into a single PDF page.
    const imgProps = doc.getImageProperties(imgData);
    const imgWidth = pageWidth;
    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

    doc.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);

    const customer = receipt.customer || {};
    const firstName =
      (customer.fullName || "").trim().split(/\s+/)[0] || receipt.receiptId;
    const safeFirstName = String(firstName)
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "");

    doc.save(`${safeFirstName || receipt.receiptId}-receipt.pdf`);
  };

  const viewReceipt = (receipt) => {
    setSelectedReceipt(receipt);
    setEditNotes(receipt.notes || "");
    setEditingReceipt(null);
    setMessage("Receipt loaded for preview");
    setMessageType("success");
    setTimeout(() => setMessage(""), 3000);
  };

  const previewLogoSrc = logoImg;

  return (
    <div className="min-h-screen animate-fade-in space-y-6">
      {/* Header */}
      <div className="animate-slide-in-up">
        <h1 className="text-3xl font-bold text-slate-100">Receipt Generator</h1>
        <p className="mt-2 text-slate-400">
          Generate, view, and download professional receipts.
        </p>
      </div>

      {/* Receipt Form */}
      <form
        onSubmit={handleReceipt}
        className="card-gradient rounded-2xl p-6 animate-slide-in-up"
      >
        <div className="grid gap-4 lg:grid-cols-3 mb-4">
          <label className="block text-sm text-slate-300">
            Customer
            <select
              value={form.customerId}
              required
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer._id} value={customer._id}>
                  {customer.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-300">
            Enrollment
            <select
              value={form.enrollmentId}
              required
              onChange={(e) =>
                setForm({ ...form, enrollmentId: e.target.value })
              }
              className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
            >
              <option value="">Select enrollment</option>
              {enrollments.map((enrollment) => (
                <option key={enrollment._id} value={enrollment._id}>
                  {enrollment.courseName} —{" "}
                  {enrollment.customer?.fullName || "Student"}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-300">
            Payment
            <select
              value={form.paymentId}
              required
              onChange={(e) => setForm({ ...form, paymentId: e.target.value })}
              className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
            >
              <option value="">Select payment</option>
              {payments.map((payment) => (
                <option key={payment._id} value={payment._id}>
                  {payment.paymentMode} — {payment.status}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block text-sm text-slate-300 mb-4">
          Notes
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
            rows="3"
            placeholder="Add any additional notes here..."
          />
        </label>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            <Plus size={20} />
            Generate Receipt
          </button>
          <div className="flex flex-col sm:flex-row items-center gap-3 text-slate-300 text-sm">
            <Search size={16} />
            <span>Receipt history updates automatically from database.</span>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div
            className={`mt-4 p-3 rounded-lg flex items-center gap-2 text-sm animate-fade-in ${
              messageType === "success"
                ? "bg-green-500/10 border border-green-500/30 text-green-300"
                : "bg-red-500/10 border border-red-500/30 text-red-300"
            }`}
          >
            {messageType === "success" ? (
              <CheckCircle size={16} />
            ) : (
              <AlertCircle size={16} />
            )}
            {message}
          </div>
        )}
      </form>

      {/* Receipt Preview */}
      {selectedReceipt && (
        <div className="card-gradient rounded-2xl overflow-hidden animate-slide-in-up">
          <div className="bg-dark-bg/50 border-b border-dark-border px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-100">
                Receipt Preview
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Viewing receipt details with instant download option.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                generatePdf(selectedReceipt).catch(console.error);
              }}
              className="btn-primary flex items-center justify-center gap-2 sm:w-auto"
            >
              <Download size={20} />
              Download PDF
            </button>
          </div>
          <div className="px-6 pb-6">
            <p className="text-xs text-slate-500 mb-3">
              Preview matches the downloadable PDF layout. PDF prints with{" "}
              <span className="text-slate-400 tabular-nums">Rs.</span> for crisp
              printing.
            </p>
            <div className="rounded-xl bg-slate-950/80 border border-slate-700/60 p-4 sm:p-8 overflow-x-auto">
              {/* A4-ratio style sheet (~595×842 pt) */}
              <article
                ref={receiptPreviewRef}
                className="mx-auto w-full max-w-[595px] min-h-[760px] bg-white text-slate-800 shadow-2xl ring-1 ring-black/10 text-[11px] leading-snug tracking-normal"
              >
                {(() => {
                  const sr = selectedReceipt;
                  const c = sr.customer || {};
                  const en = sr.enrollment || {};
                  const pay = sr.payment || {};
                  const receiptDate = sr.transactionDate
                    ? new Date(sr.transactionDate).toLocaleDateString("en-IN")
                    : "-";
                  const statusLabel = String(pay.status || "Paid")
                    .replace(/\s+/g, "-")
                    .toUpperCase();

                  const fees = Number(en.fees ?? 0);
                  const grand = Number(pay.amount ?? fees ?? 0);
                  const balance = Number(pay.balance ?? 0);

                  let pillRing = "ring-emerald-500/35 bg-emerald-50";
                  let pillText = "text-emerald-800";
                  if (statusLabel.includes("PEND")) {
                    pillRing = "ring-amber-500/35 bg-orange-50";
                    pillText = "text-orange-950";
                  } else if (statusLabel.includes("PART")) {
                    pillRing = "ring-sky-500/35 bg-sky-50";
                    pillText = "text-sky-950";
                  }

                  return (
                    <>
                      {/* Header */}
                      <div className="px-5 pt-4 pb-5 bg-[#21211F] text-white">
                        <div className="flex gap-4 items-start">
                          <img
                            src={previewLogoSrc}
                            alt=""
                            className="h-[58px] w-[58px] shrink-0 rounded-2xl bg-[#1A1A1A] shadow-md object-contain"
                          />

                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-black tracking-tight text-center text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
                              {STUDIO_NAME}
                            </h3>
                            <p className="mt-1 text-center text-[9.5px] text-white/90">
                              Payment Receipt
                            </p>
                            <div className="mt-2 text-[9.5px] text-white/80">
                              <p className="text-center break-words [overflow-wrap:anywhere]">
                                {STUDIO_ADDRESS}
                              </p>
                              <p className="text-center mt-0.5 text-[9px] text-white/75">
                                {STUDIO_PHONE}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Receipt meta row (Receipt No / Date / Status) */}
                        <div className="mt-4 grid grid-cols-[1.2fr_1fr_1fr] gap-3">
                          {/* Receipt Number */}
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
                            <p className="text-center text-[10px] font-bold">
                              RECEIPT NO
                            </p>

                            <p
                              className="mt-1 text-[10px] font-semibold text-center tabular-nums leading-tight break-words"
                              title={sr.receiptId}
                            >
                              {sr.receiptId}
                            </p>
                          </div>

                          {/* Date */}
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
                            <p className="text-center text-[10px] font-bold">
                              DATE
                            </p>

                            <p className="mt-1 text-[10px] font-semibold text-center tabular-nums whitespace-nowrap">
                              {receiptDate}
                            </p>
                          </div>

                          {/* Status */}
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
                            <p className="text-center text-[10px] font-bold">
                              STATUS
                            </p>

                            <div className="mt-2 flex justify-center">
                              <span
                                className={`rounded-md px-3 py-0.5 text-[8px] font-bold ring-1 ${pillRing} ${pillText} whitespace-nowrap`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="h-px bg-[#D9A62A]" />

                      <div className="p-5 space-y-5">
                        {/* Bill To (customer details) */}
                        <section className="rounded-md border border-slate-200 p-4">
                          <p className="text-[11px] font-bold text-slate-900 mb-3">
                            Bill To
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10.2px]">
                            <div className="space-y-2">
                              <div>
                                <p className="text-slate-600">Name</p>
                                <p className="font-semibold text-slate-900 break-words">
                                  {c.fullName || "—"}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-600">Mobile</p>
                                <p className="font-semibold text-slate-900 tabular-nums">
                                  {c.phone || "—"}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-600">Email</p>
                                <p className="font-semibold text-slate-900 break-all">
                                  <a
                                    className="underline"
                                    href={`mailto:${c.email || ""}`}
                                  >
                                    {c.email || "—"}
                                  </a>
                                </p>
                              </div>
                            </div>

                            {/* Additional details */}
                            <div className="space-y-2 text-[10.2px]">
                              <div>
                                <p className="text-slate-600">Membership ID</p>
                                <p className="font-semibold text-slate-900 tabular-nums">
                                  {en.enrollmentId || "—"}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-600">Batch</p>
                                <p className="font-semibold text-slate-900">
                                  {en.batch || "—"}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-600">Duration</p>
                                <p className="font-semibold text-slate-900">
                                  {en.duration || "—"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </section>

                        {/* Membership Table */}
                        <section>
                          <p className="text-[11px] font-bold text-slate-900 mb-2">
                            Membership Details
                          </p>
                          <div className="rounded-md overflow-hidden border border-slate-200">
                            <div className="grid grid-cols-[28px_minmax(0,1fr)_82px_72px_96px_110px] bg-slate-100 text-[8.8px] font-bold text-slate-800 border-b border-slate-200">
                              <div className="px-1 py-2 text-center">Sr</div>
                              <div className="py-2 pl-2 pr-2">
                                Course/Service
                              </div>
                              <div className="py-2 pr-1 text-center">Batch</div>
                              <div className="py-2 pr-1 text-center">
                                Duration
                              </div>
                              <div className="py-2 text-right pr-2 tabular-nums">
                                Unit Price
                              </div>
                              <div className="py-2 text-right pr-2 tabular-nums">
                                Amount
                              </div>
                            </div>

                            <div className="grid grid-cols-[28px_minmax(0,1fr)_82px_72px_96px_110px] bg-white text-[9.2px] items-center border-b border-slate-200">
                              <div className="py-4 text-center text-slate-700 tabular-nums">
                                1
                              </div>
                              <div className="py-4 pl-2 pr-2 font-medium text-slate-900 break-words">
                                {en.courseName || "—"}
                              </div>
                              <div className="py-4 text-slate-600 truncate text-center">
                                {en.batch || "—"}
                              </div>
                              <div className="py-4 text-slate-600 truncate text-center">
                                {en.duration || "—"}
                              </div>
                              <div className="py-4 pr-2 text-right tabular-nums whitespace-nowrap">
                                ₹ {formatCurrencyINR(fees)}
                              </div>
                              <div className="py-4 pr-2 text-right tabular-nums font-bold whitespace-nowrap">
                                ₹ {formatCurrencyINR(grand)}
                              </div>
                            </div>

                            {/* Financial Summary */}
                            <div className="bg-white px-3 py-4">
                              <div className="flex flex-col gap-3 items-end max-w-[320px] ml-auto tabular-nums">
                                <div className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 w-full text-right pt-3 border-t border-slate-200">
                                  <span className="text-slate-700">
                                    Subtotal
                                  </span>
                                  <span className="font-semibold whitespace-nowrap">
                                    ₹ {formatCurrencyINR(fees)}
                                  </span>
                                  <span className="text-slate-700">
                                    Discount
                                  </span>
                                  <span className="whitespace-nowrap">
                                    ₹ {formatCurrencyINR(0)}
                                  </span>
                                  <span className="text-slate-700">Tax</span>
                                  <span className="whitespace-nowrap">
                                    ₹ {formatCurrencyINR(0)}
                                  </span>
                                </div>

                                <div className="h-px w-full bg-[#D9A62A]" />

                                <div className="grid grid-cols-[1fr_auto] gap-x-6 w-full items-baseline pb-1">
                                  <span className="font-bold text-slate-900">
                                    Amount Paid
                                  </span>
                                  <span className="text-[10.2px] font-bold whitespace-nowrap">
                                    ₹ {formatCurrencyINR(grand)}
                                  </span>
                                </div>

                                <div className="w-full rounded-md bg-amber-50 border border-amber-200 px-3 py-2">
                                  <div className="flex justify-between items-center gap-3">
                                    <span className="text-[9.7px] font-bold text-slate-700">
                                      Balance Due
                                    </span>
                                    <span className="text-[10.2px] font-extrabold text-slate-900 whitespace-nowrap">
                                      ₹ {formatCurrencyINR(balance)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </section>

                        {/* Payment Details Table */}
                        <section className="rounded-md border border-slate-200 p-4">
                          <p className="text-[11px] font-bold text-slate-900 mb-3">
                            Payment Details
                          </p>
                          <div className="rounded-md overflow-hidden border border-slate-200">
                            <div className="grid grid-cols-[1.05fr_0.85fr_1.2fr_1.15fr] bg-slate-100 text-[8.8px] font-bold text-slate-800 border-b border-slate-200">
                              <div className="py-2 px-3">Payment Method</div>
                              <div className="py-2 px-3 text-right">
                                Paid On
                              </div>
                              <div className="py-2 px-3">Transaction ID</div>
                              <div className="py-2 px-3">Bank/Reference</div>
                            </div>

                            <div className="grid grid-cols-[1.05fr_0.85fr_1.2fr_1.15fr] bg-white text-[9.4px] items-center">
                              <div className="py-3 px-3 text-slate-700">
                                {pay.paymentMode || "—"}
                              </div>
                              <div className="py-3 px-3 text-right font-semibold tabular-nums">
                                {receiptDate}
                              </div>
                              <div className="py-3 px-3">
                                <div className="max-w-[210px] ml-auto">
                                  <span
                                    className="block text-slate-900 font-semibold truncate"
                                    title={pay.transactionId}
                                  >
                                    {pay.transactionId || "—"}
                                  </span>
                                </div>
                              </div>
                              <div className="py-3 px-3">
                                <div className="max-w-[190px]">
                                  <span
                                    className="block text-right text-slate-800 truncate"
                                    title={pay.reference}
                                  >
                                    {pay.reference || "—"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </section>

                        {/* Terms */}
                        <section className="rounded-md border border-slate-200 bg-slate-50/80 p-4 text-[8.8px] text-slate-700 space-y-2">
                          <p className="font-bold text-slate-900 text-[10.5px]">
                            Terms & Conditions
                          </p>
                          <ul className="list-none space-y-1.6">
                            <li>
                              Fees once paid are non-refundable unless approved
                              by management.
                            </li>
                            <li>
                              Membership is non-transferable and valid only for
                              the enrolled student.
                            </li>
                            <li>Retain this receipt for future reference.</li>
                          </ul>
                        </section>

                        {/* Signatures */}
                        <section className="grid grid-cols-2 gap-10 pt-2">
                          <div>
                            <div className="h-10 border-t border-slate-300 mt-4" />
                            <p className="text-[8.9px] text-slate-600 font-medium mt-2">
                              Student Signature
                            </p>
                          </div>
                          <div>
                            <div className="h-10 border-t border-slate-300 mt-4" />
                            <p className="text-[8.9px] text-slate-600 text-right sm:text-left text-slate-600 font-medium mt-2">
                              Authorized Signatory
                            </p>
                          </div>
                        </section>

                        <footer className="flex flex-col sm:flex-row sm:justify-between items-center gap-2 pt-4 text-[8.3px] text-slate-500">
                          <div className="w-full text-center">
                            This is a computer-generated receipt
                          </div>
                        </footer>
                      </div>
                    </>
                  );
                })()}
              </article>
            </div>
          </div>
          {editingReceipt && (
            <div className="border-t border-dark-border bg-dark-bg/60 p-6">
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Edit Receipt Notes
                  </p>
                  <p className="text-xs text-slate-500">
                    Update the receipt details and save changes.
                  </p>
                </div>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows="4"
                  className="w-full rounded-2xl bg-dark-card border border-dark-border px-4 py-3 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleUpdateReceipt}
                    className="btn-primary flex items-center justify-center gap-2"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingReceipt(null)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Receipt Filters */}
      <div className="card-gradient rounded-2xl p-6 animate-slide-in-up">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-4 lg:grid-cols-4 flex-1">
            <label className="block text-sm text-slate-300">
              Search
              <input
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search by receipt, student, course"
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Status
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>All</option>
                <option>Paid</option>
                <option>Pending</option>
                <option>Partial</option>
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Course
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>All</option>
                {Array.from(
                  new Set(
                    enrollments.map((enrollment) => enrollment.courseName),
                  ),
                ).map((course) => (
                  <option key={course}>{course}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Batch
              <select
                value={filterBatch}
                onChange={(e) => setFilterBatch(e.target.value)}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>All</option>
                {Array.from(
                  new Set(enrollments.map((enrollment) => enrollment.batch)),
                ).map((batch) => (
                  <option key={batch}>{batch}</option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            onClick={() => setSortNewestFirst((prev) => !prev)}
            className="btn-secondary w-full lg:w-auto flex items-center justify-center gap-2"
          >
            <span>{sortNewestFirst ? "Newest First" : "Oldest First"}</span>
          </button>
        </div>
      </div>

      {/* Saved Receipts Table */}
      <div className="card-gradient rounded-2xl overflow-hidden animate-slide-in-up">
        <div className="border-b border-dark-border bg-dark-bg/50 px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-100">
            Saved Receipts ({filteredReceipts.length})
          </h2>
          <div className="flex flex-wrap gap-2 text-slate-400 text-sm">
            <span>{receipts.length} total receipts</span>
            <span>{filteredReceipts.length} shown</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-fixed divide-y divide-dark-border text-left text-sm">
            <thead className="bg-dark-bg/50">
              <tr>
                <th className="px-6 py-3 font-medium text-slate-300">
                  Receipt ID
                </th>
                <th className="px-6 py-3 font-medium text-slate-300">
                  Student
                </th>
                <th className="px-6 py-3 font-medium text-slate-300">Course</th>
                <th className="px-6 py-3 font-medium text-slate-300">Batch</th>
                <th className="px-6 py-3 font-medium text-slate-300">Status</th>
                <th className="px-6 py-3 font-medium text-slate-300 text-right whitespace-nowrap">
                  Amount
                </th>
                <th className="px-6 py-3 font-medium text-slate-300">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border">
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-6 py-8 text-center text-slate-400"
                  >
                    No matching receipts found.
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((receipt) => (
                  <tr
                    key={receipt._id}
                    className="hover:bg-dark-bg/50 transition"
                  >
                    <td className="px-6 py-4 font-medium text-slate-100">
                      {receipt.receiptId}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {receipt.customer?.fullName}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {receipt.enrollment?.courseName}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {receipt.enrollment?.batch}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {receipt.payment?.status}
                    </td>
                    <td className="px-6 py-4 font-medium text-green-300 text-right whitespace-nowrap tabular-nums">
                      ₹ {formatCurrencyINR(receipt.payment?.amount)}
                    </td>
                    <td className="px-6 py-4 space-x-2 flex flex-wrap">
                      <button
                        onClick={() => viewReceipt(receipt)}
                        className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 hover:bg-blue-500/30 transition"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => {
                          generatePdf(receipt).catch(console.error);
                        }}
                        className="p-2 rounded-lg bg-green-500/20 border border-green-500/30 text-green-300 hover:bg-green-500/30 transition"
                        title="Download"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingReceipt(receipt);
                          setEditNotes(receipt.notes || "");
                          setSelectedReceipt(receipt);
                        }}
                        className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-300 hover:bg-amber-500/30 transition"
                        title="Edit"
                      >
                        <Edit3 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ReceiptsPage;

//
// {/* <div className="mt-4 grid grid-cols-[1.2fr_1fr_1fr] gap-3">
//   {/* Receipt Number */}
//   <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
//     <p className="text-center text-[10px] font-bold">RECEIPT NO</p>

//     <p
//       className="mt-1 text-[10px] font-semibold text-center tabular-nums leading-tight break-words"
//       title={sr.receiptId}
//     >
//       {sr.receiptId}
//     </p>
//   </div>

//   {/* Date */}
//   <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
//     <p className="text-center text-[10px] font-bold">DATE</p>

//     <p className="mt-1 text-[10px] font-semibold text-center tabular-nums whitespace-nowrap">
//       {receiptDate}
//     </p>
//   </div>

//   {/* Status */}
//   <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 shadow-sm">
//     <p className="text-center text-[10px] font-bold">STATUS</p>

//     <div className="mt-2 flex justify-center">
//       <span
//         className={`rounded-md px-3 py-0.5 text-[8px] font-bold ring-1 ${pillRing} ${pillText} whitespace-nowrap`}
//       >
//         {statusLabel}
//       </span>
//     </div>
//   </div>
// </div> */}
//
