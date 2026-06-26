import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, DollarSign, Receipt, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { fetchCustomers, fetchEnrollments, fetchPayments, fetchReceipts } from '../api';
import { formatCurrencyINR, getMembershipMeta } from '../utils/formatting';

function MetricCard({ icon: Icon, title, value, subtext, trend, trendType = 'up', color }) {
  const colorClasses = {
    purple: 'from-purple-500/20 to-blue-500/20 border-purple-500/30',
    green: 'from-green-500/20 to-emerald-500/20 border-green-500/30',
    blue: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
    orange: 'from-orange-500/20 to-red-500/20 border-orange-500/30',
  };

  const iconColors = {
    purple: 'text-purple-400',
    green: 'text-green-400',
    blue: 'text-blue-400',
    orange: 'text-orange-400',
  };

  return (
    <div className={`metric-card bg-gradient-to-br ${colorClasses[color] || colorClasses.purple} animate-slide-in-up`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-lg bg-dark-bg/50 ${iconColors[color] || iconColors.purple}`}>
          <Icon size={28} />
        </div>
        <div className={`flex items-center gap-1 text-xs font-semibold ${trendType === 'up' ? 'text-green-400' : 'text-red-400'}`}>
          {trendType === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
          {trend}
        </div>
      </div>
      <p className="text-slate-400 text-sm mb-1">{title}</p>
      <h3 className="text-3xl font-bold text-slate-100 mb-2">{value}</h3>
      <p className="text-slate-500 text-xs">{subtext}</p>
    </div>
  );
}

function DashboardPage({ logout }) {
  const [metrics, setMetrics] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [membershipReminders, setMembershipReminders] = useState([]);
  const [navCards] = useState([
    { label: 'Customers', href: '/customers', desc: 'Add and update student records', icon: Users },
    { label: 'Enrollments', href: '/enrollments', desc: 'Assign courses and track batches', icon: BookOpen },
    { label: 'Payments', href: '/enrollments', desc: 'Track fee status and balances', icon: DollarSign },
    { label: 'Receipts', href: '/receipts', desc: 'Generate instant PDF receipts', icon: Receipt },
  ]);

  useEffect(() => {
    const loadDashboard = async () => {
      const [customers, enrollments, payments, receipts] = await Promise.all([
        fetchCustomers(),
        fetchEnrollments(),
        fetchPayments(),
        fetchReceipts(),
      ]);

      const totalStudents = customers.length;
      const activeEnrollments = enrollments.filter((item) => new Date(item.endDate) >= new Date()).length;
      const totalRevenue = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      const pendingPayments = payments.filter((payment) => payment.status === 'Pending').length;
      const newReceipts = receipts.slice(0, 4).map((receipt) => ({
        label: receipt.receiptId,
        student: receipt.customer?.fullName || 'Student',
        amount: receipt.payment?.amount || 0,
        status: receipt.payment?.status || 'Paid',
      }));
      const reminders = enrollments
        .map((enrollment) => {
          const membershipMeta = getMembershipMeta(enrollment.endDate);
          return {
            id: enrollment._id,
            student: enrollment.customer?.fullName || 'Student',
            plan: enrollment.courseName || 'Membership',
            startDate: enrollment.startDate,
            endDate: enrollment.endDate,
            ...membershipMeta,
          };
        })
        .filter((entry) => entry.status === 'Expiring Soon' || entry.status === 'Expired')
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 6);

      setMetrics([
        {
          icon: Users,
          title: 'Total Students',
          value: totalStudents,
          subtext: 'Real enrolled students',
          trend: `${activeEnrollments}/${totalStudents}`,
          trendType: 'up',
          color: 'purple',
        },
        {
          icon: DollarSign,
          title: 'Total Revenue',
          value: `₹ ${formatCurrencyINR(totalRevenue)}`,
          subtext: 'Collected from payments',
          trend: `${pendingPayments} pending`,
          trendType: pendingPayments > 0 ? 'down' : 'up',
          color: 'green',
        },
        {
          icon: BookOpen,
          title: 'Active Enrollments',
          value: activeEnrollments,
          subtext: 'Current active batches',
          trend: `${receipts.length} receipts`,
          trendType: 'up',
          color: 'blue',
        },
        {
          icon: Receipt,
          title: 'Pending Payments',
          value: pendingPayments,
          subtext: 'Real payment statuses',
          trend: `${payments.length} transactions`,
          trendType: pendingPayments > 0 ? 'down' : 'up',
          color: 'orange',
        },
      ]);

      setRecentActivity(newReceipts);
      setMembershipReminders(reminders);
    };

    loadDashboard();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Metrics Grid */}
      <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, idx) => (
          <div key={idx} style={{ animationDelay: `${idx * 100}ms` }}>
            <MetricCard {...metric} />
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 mb-8 lg:grid-cols-3">
        <div className="lg:col-span-2 card-gradient p-6 rounded-2xl animate-slide-in-up">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-100">Enrollment Activity</h3>
              <p className="text-sm text-slate-400 mt-1">Live overview of recent receipts and courses</p>
            </div>
            <TrendingUp className="text-primary-400" size={24} />
          </div>
          <div className="h-64 flex items-end justify-between gap-2">
            {[35, 60, 52, 78, 96, 68, 84].map((height, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-3xl bg-gradient-to-t from-amber-400/20 to-transparent opacity-90 hover:opacity-100 transition-all duration-300"
                style={{ height: `${(height / 100) * 100}%` }}
              />
            ))}
          </div>
        </div>

        <div className="card-gradient p-6 rounded-2xl animate-slide-in-up" style={{ animationDelay: '100ms' }}>
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Recent Receipts</h3>
          <div className="space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.map((item) => (
                <div key={item.label} className="flex items-center justify-between p-3 bg-dark-bg/70 rounded-xl border border-dark-border">
                  <div>
                    <p className="text-sm font-medium text-slate-100">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.student}</p>
                  </div>
                  <span className="text-xs font-semibold text-amber-300 whitespace-nowrap tabular-nums">₹ {formatCurrencyINR(item.amount)}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No receipts available yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="card-gradient p-6 rounded-2xl mb-8 animate-slide-in-up">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-100">Membership Expiry Reminders</h3>
            <p className="text-sm text-slate-400 mt-1">Dynamic alerts based on joining and expiry dates.</p>
          </div>
        </div>
        {membershipReminders.length === 0 ? (
          <p className="text-sm text-slate-500">No memberships expiring soon.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed divide-y divide-dark-border text-left text-sm">
              <thead className="bg-dark-bg/50">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-300">Student</th>
                  <th className="px-4 py-3 font-medium text-slate-300">Membership Plan</th>
                  <th className="px-4 py-3 font-medium text-slate-300">Joining Date</th>
                  <th className="px-4 py-3 font-medium text-slate-300">Expiry Date</th>
                  <th className="px-4 py-3 font-medium text-slate-300">Status</th>
                  <th className="px-4 py-3 font-medium text-slate-300 text-right whitespace-nowrap">Countdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {membershipReminders.map((item) => {
                  const toneClass = item.tone === 'danger'
                    ? 'text-red-300 bg-red-500/10 border-red-500/30'
                    : 'text-amber-300 bg-amber-500/10 border-amber-500/30';
                  return (
                    <tr key={item.id} className="hover:bg-dark-bg/50 transition">
                      <td className="px-4 py-3 font-medium text-slate-100">{item.student}</td>
                      <td className="px-4 py-3 text-slate-300">{item.plan}</td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{new Date(item.startDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{new Date(item.endDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${toneClass}`}>{item.status}</span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums font-semibold text-slate-200">{item.countdownLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-100 mb-4">Quick Navigation</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {navCards.map((card, idx) => {
            const CardIcon = card.icon;
            return (
              <Link
                key={card.href}
                to={card.href}
                style={{ animationDelay: `${idx * 100}ms` }}
                className="card-gradient p-6 rounded-2xl hover:shadow-glow transition-all duration-300 hover:-translate-y-1 group animate-slide-in-up"
              >
                <div className="flex items-start justify-between mb-3">
                  <CardIcon className="text-primary-400 group-hover:scale-110 transition-transform" size={28} />
                </div>
                <h4 className="text-lg font-semibold text-slate-100 mb-1">{card.label}</h4>
                <p className="text-sm text-slate-400">{card.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
