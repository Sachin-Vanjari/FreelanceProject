import { useEffect, useState } from 'react';
import { createEnrollment, createPayment, fetchCustomers, fetchEnrollments, fetchPayments } from '../api';
import { Plus, AlertCircle, CheckCircle, Wallet, BookOpen } from 'lucide-react';
import { formatCurrencyINR, getMembershipMeta } from '../utils/formatting';


const initialForm = {
  customerId: '',
  courseName: '',
  batch: 'Morning',
  duration: '1 month',
  startDate: '',
  fees: '',
  paymentMode: 'Cash',
  paymentStatus: 'Paid',
  paymentAmount: '',
  transactionId: '',
  paymentReference: '',
};
const initialPayment = { enrollmentId: '', paymentMode: 'Cash', status: 'Paid', amount: '', transactionId: '', reference: '' };

function StatusBadge({ status }) {
  const badges = {
    'Paid': 'bg-green-500/20 border-green-500/30 text-green-300',
    'Pending': 'bg-orange-500/20 border-orange-500/30 text-orange-300',
    'Partial': 'bg-blue-500/20 border-blue-500/30 text-blue-300',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${badges[status] || badges['Pending']}`}>
      {status}
    </span>
  );
}

function MembershipBadge({ tone, label }) {
  const badgeClasses = {
    success: 'bg-green-500/20 border-green-500/30 text-green-300',
    warning: 'bg-amber-500/20 border-amber-500/30 text-amber-300',
    danger: 'bg-red-500/20 border-red-500/30 text-red-300',
    neutral: 'bg-slate-500/20 border-slate-500/30 text-slate-300',
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${badgeClasses[tone] || badgeClasses.neutral}`}>
      {label}
    </span>
  );
}

function EnrollmentsPage() {
  const [customers, setCustomers] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [paymentForm, setPaymentForm] = useState(initialPayment);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  useEffect(() => {
    loadEnrollmentsPage();

    const onCustomersChanged = async () => {
      try {
        const customersData = await fetchCustomers();
        const enrollmentsData = await fetchEnrollments();
        setCustomers(customersData);
        setEnrollments(enrollmentsData);
        setAvailableCustomers(computeAvailableCustomers(customersData, enrollmentsData));
      } catch (e) {
        // ignore sync refresh failures
      }
    };

    window.addEventListener('customers:changed', onCustomersChanged);
    return () => window.removeEventListener('customers:changed', onCustomersChanged);
  }, []);

  const computeAvailableCustomers = (customerList, enrollmentList) => {
    const now = new Date();

    const activeCustomerIds = new Set(
      enrollmentList
        .filter((enrollment) => {
          const end = enrollment?.endDate ? new Date(enrollment.endDate) : null;
          return end && end >= now;
        })
        .map((enrollment) => {
          // enrollment.customer can be:
          // 1) populated object: { _id: '...' }
          // 2) raw ObjectId string
          // 3) undefined/null (defensive)
          const cust = enrollment?.customer;
          if (!cust) return null;
          if (typeof cust === 'object') return cust?._id ?? null;
          return cust;
        })
        .filter(Boolean)
    );

    return customerList.filter((customer) => {
      const id = customer?._id;
      return id && !activeCustomerIds.has(id);
    });
  };

  const loadEnrollmentsPage = async () => {
    const [customersData, enrollmentsData, paymentsData] = await Promise.all([
      fetchCustomers(),
      fetchEnrollments(),
      fetchPayments(),
    ]);
    setCustomers(customersData);
    setEnrollments(enrollmentsData);
    setPayments(paymentsData);
    setAvailableCustomers(computeAvailableCustomers(customersData, enrollmentsData));
  };

  const refreshEnrollments = async (customersSnapshot = customers) => {
    const data = await fetchEnrollments();
    setEnrollments(data);
    setAvailableCustomers(computeAvailableCustomers(customersSnapshot, data));
  };

  const refreshPayments = async () => {
    const data = await fetchPayments();
    setPayments(data);
  };

  const handleEnrollmentSave = async (e) => {
    e.preventDefault();
    try {
      const enrollmentData = {
        customerId: form.customerId,
        courseName: form.courseName,
        batch: form.batch,
        duration: form.duration,
        startDate: form.startDate,
        fees: Number(form.fees),
      };

      if (Number(form.paymentAmount) > 0) {
        enrollmentData.payment = {
          paymentMode: form.paymentMode,
          status: form.paymentStatus,
          amount: Number(form.paymentAmount),
          transactionId: form.transactionId,
          reference: form.paymentReference,
        };
      }

      const response = await createEnrollment(enrollmentData);
      const createdEnrollment = response.enrollment || response;
      const receiptCreated = response.receipt;

      setMessage(receiptCreated ? 'Enrollment and receipt generated successfully' : 'Enrollment saved successfully');
      setMessageType('success');
      setForm(initialForm);

      // Refresh customers too to keep the Customer->Enrollment flow in sync.
      const latestCustomers = await fetchCustomers();
      setCustomers(latestCustomers);

      await refreshEnrollments(latestCustomers);
      await refreshPayments();

      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save enrollment');
      setMessageType('error');
    }
  };

  const handlePaymentSave = async (e) => {
    e.preventDefault();
    try {
      await createPayment(paymentForm);
      setMessage('Payment recorded successfully');
      setMessageType('success');
      setPaymentForm(initialPayment);
      refreshPayments();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save payment');
      setMessageType('error');
    }
  };

  const isOnlineMode = ['UPI', 'Card', 'Bank Transfer'].includes(paymentForm.paymentMode);

  return (
    <div className="min-h-screen animate-fade-in space-y-6">
      {/* Header */}
      <div className="animate-slide-in-up">
        <h1 className="text-3xl font-bold text-slate-100">Enrollment & Payment</h1>
        <p className="mt-2 text-slate-400">Create enrollments, track payments, and keep data accurate.</p>
      </div>

      {/* Forms Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Enrollment Form */}
        <form onSubmit={handleEnrollmentSave} className="card-gradient rounded-2xl p-6 animate-slide-in-left">
          <div className="flex items-center gap-2 mb-6">
            <BookOpen className="text-primary-400" size={24} />
            <h2 className="text-xl font-semibold text-slate-100">New Enrollment</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Customer
              <select
                value={form.customerId}
                required
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option value="">Select customer</option>
                {availableCustomers.map((customer) => (
                  <option key={customer._id} value={customer._id}>{customer.fullName}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Course Name
              <input
                value={form.courseName}
                required
                onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Batch
              <select
                value={form.batch}
                onChange={(e) => setForm({ ...form, batch: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>Morning</option>
                <option>Evening</option>
                <option>Custom</option>
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Duration
              <select
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>1 month</option>
                <option>3 months</option>
                <option>6 months</option>
              </select>
            </label>
            <label className="block text-sm text-slate-300 sm:col-span-2">
              Start Date
              <input
                type="date"
                value={form.startDate}
                required
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              />
            </label>
            <label className="block text-sm text-slate-300">
              Fees (₹)
              <input
                type="number"
                value={form.fees}
                required
                onChange={(e) => setForm({ ...form, fees: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              />
            </label>
            <div className="sm:col-span-2">
              <h3 className="text-base font-semibold text-slate-100 mb-3">Initial Payment (optional)</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm text-slate-300">
                  Payment Mode
                  <select
                    value={form.paymentMode}
                    onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                  >
                    <option>Cash</option>
                    <option>UPI</option>
                    <option>Card</option>
                    <option>Bank Transfer</option>
                  </select>
                </label>
                <label className="block text-sm text-slate-300">
                  Payment Status
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                  >
                    <option>Paid</option>
                    <option>Partial</option>
                    <option>Pending</option>
                  </select>
                </label>
                <label className="block text-sm text-slate-300">
                  Amount Paid (₹)
                  <input
                    type="number"
                    value={form.paymentAmount}
                    onChange={(e) => setForm({ ...form, paymentAmount: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                    placeholder="0"
                  />
                </label>
                <label className="block text-sm text-slate-300">
                  Transaction ID
                  <input
                    type="text"
                    value={form.transactionId}
                    onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                    placeholder="Optional"
                  />
                </label>
                <label className="block text-sm text-slate-300 sm:col-span-2">
                  Payment Reference / Notes
                  <input
                    type="text"
                    value={form.paymentReference}
                    onChange={(e) => setForm({ ...form, paymentReference: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                    placeholder="Reference or bank details"
                  />
                </label>
              </div>
            </div>
          </div>
          {availableCustomers.length === 0 && (
            <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-sm text-amber-300">
              <AlertCircle size={16} />
              No available customers. All are in active courses.
            </div>
          )}
          <button type="submit" className="mt-6 w-full btn-primary flex items-center justify-center gap-2">
            <Plus size={20} />
            Save Enrollment
          </button>
        </form>

        {/* Payment Form */}
        <form onSubmit={handlePaymentSave} className="card-gradient rounded-2xl p-6 animate-slide-in-left" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2 mb-6">
            <Wallet className="text-green-400" size={24} />
            <h2 className="text-xl font-semibold text-slate-100">Record Payment</h2>
          </div>
          <div className="space-y-4">
            <label className="block text-sm text-slate-300">
              Enrollment
              <select
                value={paymentForm.enrollmentId}
                required
                onChange={(e) => setPaymentForm({ ...paymentForm, enrollmentId: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option value="">Select enrollment</option>
                {enrollments.map((enrollment) => (
                  <option key={enrollment._id} value={enrollment._id}>
                    {enrollment.courseName} — {enrollment.customer?.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Payment Mode
              <select
                value={paymentForm.paymentMode}
                onChange={(e) => setPaymentForm({ ...paymentForm, paymentMode: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>Cash</option>
                <option>UPI</option>
                <option>Card</option>
                <option>Bank Transfer</option>
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Status
              <select
                value={paymentForm.status}
                onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              >
                <option>Paid</option>
                <option>Pending</option>
                <option>Partial</option>
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Amount (₹)
              <input
                type="number"
                value={paymentForm.amount}
                required
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
              />
            </label>
            {isOnlineMode && (
              <>
                <label className="block text-sm text-slate-300">
                  Transaction ID
                  <input
                    type="text"
                    value={paymentForm.transactionId}
                    required
                    onChange={(e) => setPaymentForm({ ...paymentForm, transactionId: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                  />
                </label>
                <label className="block text-sm text-slate-300">
                  Payment Reference / Bank Name
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    className="mt-2 w-full rounded-lg bg-dark-card border border-dark-border px-4 py-2.5 text-slate-100 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                  />
                </label>
              </>
            )}
          </div>
          <button type="submit" className="mt-6 w-full btn-primary flex items-center justify-center gap-2" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
            <Plus size={20} />
            Record Payment
          </button>
        </form>
      </div>

      {/* Message Alert */}
      {message && (
        <div
          className={`p-4 rounded-lg flex items-center gap-2 animate-fade-in ${
            messageType === 'success'
              ? 'bg-green-500/10 border border-green-500/30 text-green-300'
              : 'bg-red-500/10 border border-red-500/30 text-red-300'
          }`}
        >
          {messageType === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {message}
        </div>
      )}

      {/* Enrollments Table */}
      <div className="card-gradient rounded-2xl overflow-hidden animate-slide-in-up">
        <div className="border-b border-dark-border bg-dark-bg/50 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-100">Enrollment Records ({enrollments.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-fixed divide-y divide-dark-border text-left text-sm">
            <thead className="bg-dark-bg/50">
              <tr>
                <th className="px-6 py-3 font-medium text-slate-300">Student</th>
                <th className="px-6 py-3 font-medium text-slate-300">Membership Plan</th>
                <th className="px-6 py-3 font-medium text-slate-300">Batch</th>
                <th className="px-6 py-3 font-medium text-slate-300">Joining Date</th>
                <th className="px-6 py-3 font-medium text-slate-300">Expiry Date</th>
                <th className="px-6 py-3 font-medium text-slate-300">Membership Status</th>
                <th className="px-6 py-3 font-medium text-slate-300 text-right whitespace-nowrap">Days Left</th>
                <th className="px-6 py-3 font-medium text-slate-300 text-right whitespace-nowrap">Fees</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-slate-400">
                    No enrollments found. Create one to get started!
                  </td>
                </tr>
              ) : (
                enrollments.map((enrollment) => {
                  const membershipMeta = getMembershipMeta(enrollment.endDate);
                  return (
                    <tr key={enrollment._id} className="hover:bg-dark-bg/50 transition">
                      <td className="px-6 py-4 font-medium text-slate-100">{enrollment.customer?.fullName}</td>
                      <td className="px-6 py-4 text-slate-300">{enrollment.courseName}</td>
                      <td className="px-6 py-4 text-slate-400 whitespace-nowrap">{enrollment.batch}</td>
                      <td className="px-6 py-4 text-slate-400 whitespace-nowrap">{new Date(enrollment.startDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-slate-400 whitespace-nowrap">{new Date(enrollment.endDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <MembershipBadge tone={membershipMeta.tone} label={membershipMeta.status} />
                      </td>
                      <td className="px-6 py-4 text-right text-slate-200 whitespace-nowrap tabular-nums">{membershipMeta.countdownLabel}</td>
                      <td className="px-6 py-4 text-right font-medium text-primary-300 whitespace-nowrap tabular-nums">₹ {formatCurrencyINR(enrollment.fees)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payments Table */}
      <div className="card-gradient rounded-2xl overflow-hidden animate-slide-in-up" style={{ animationDelay: '100ms' }}>
        <div className="border-b border-dark-border bg-dark-bg/50 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-100">Payment History ({payments.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-fixed divide-y divide-dark-border text-left text-sm">
            <thead className="bg-dark-bg/50">
              <tr>
                <th className="px-6 py-3 font-medium text-slate-300">Enrollment</th>
                <th className="px-6 py-3 font-medium text-slate-300">Mode</th>
                <th className="px-6 py-3 font-medium text-slate-300">Status</th>
                <th className="px-6 py-3 font-medium text-slate-300 text-right whitespace-nowrap">Amount</th>
                <th className="px-6 py-3 font-medium text-slate-300 text-right whitespace-nowrap">Balance</th>
                <th className="px-6 py-3 font-medium text-slate-300">Transaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-400">
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-dark-bg/50 transition">
                    <td className="px-6 py-4 font-medium text-slate-100">{payment.enrollment?.courseName}</td>
                    <td className="px-6 py-4 text-slate-400">{payment.paymentMode}</td>
                    <td className="px-6 py-4"><StatusBadge status={payment.status} /></td>
                    <td className="px-6 py-4 font-medium text-green-300 text-right whitespace-nowrap tabular-nums">₹ {formatCurrencyINR(payment.amount)}</td>
                    <td className="px-6 py-4 font-medium text-slate-300 text-right whitespace-nowrap tabular-nums">₹ {formatCurrencyINR(payment.balance)}</td>
                    <td className="px-6 py-4 text-slate-400 text-xs">{payment.transactionId || '-'}</td>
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

export default EnrollmentsPage;
