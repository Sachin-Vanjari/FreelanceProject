import { useEffect, useState } from 'react';
import { createCustomer, deleteCustomer, fetchCustomers, updateCustomer } from '../api';
import { Plus, Edit2, Trash2, AlertCircle, CheckCircle } from 'lucide-react';

const initialForm = { fullName: '', email: '', phone: '', address: '' };

function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const loadCustomers = async () => {
    const data = await fetchCustomers();
    setCustomers(data);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const saveCustomer = async (e) => {
    e.preventDefault();
    try {
      if (selectedId) {
        await updateCustomer(selectedId, form);
        setMessage('Customer updated successfully');
        setMessageType('success');
      } else {
        await createCustomer(form);
        setMessage('Customer added successfully');
        setMessageType('success');
      }
      setForm(initialForm);
      setSelectedId(null);

      await loadCustomers();

      // Notify other open modules (Enrollments) to refresh customer dropdowns immediately.
      window.dispatchEvent(new CustomEvent('customers:changed'));

      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save customer');
      setMessageType('error');
    }
  };

  const editCustomer = (customer) => {
    setForm({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
    });
    setSelectedId(customer._id);
    setMessage('Editing customer');
    setMessageType('info');
  };

  const removeCustomer = async (id) => {
    if (confirm('Are you sure you want to delete this customer?')) {
      await deleteCustomer(id);
      setMessage('Customer deleted');
      setMessageType('success');
      loadCustomers();
      setTimeout(() => setMessage(''), 3000);
    }
  };

  return (
    <div className="min-h-screen animate-fade-in">
      {/* Header */}
      <div className="mb-8 animate-slide-in-up">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Customer Management</h1>
            <p className="mt-2 text-slate-400">Add, edit, and delete customer profiles. No duplicates allowed.</p>
          </div>
          <div className="px-4 py-2 rounded-lg bg-primary-500/10 border border-primary-500/30 text-primary-300 text-sm font-medium">
            Total Customers: {customers.length}
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Form Section */}
        <form onSubmit={saveCustomer} className="card-gradient rounded-2xl p-6 animate-slide-in-left h-fit">
          <h2 className="text-xl font-semibold text-slate-100 mb-6 flex items-center gap-2">
            <Plus size={24} className="text-primary-400" />
            {selectedId ? 'Edit Customer' : 'New Customer'}
          </h2>

          <div className="space-y-4">
            {[
              { field: 'fullName', label: 'Full Name', type: 'text', required: true },
              { field: 'email', label: 'Email', type: 'email', required: true },
              { field: 'phone', label: 'Phone', type: 'text', required: true },
              { field: 'address', label: 'Address', type: 'text', required: false },
            ].map(({ field, label, type, required }) => (
              <div key={field}>
                <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
                <input
                  type={type}
                  value={form[field]}
                  required={required}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-lg bg-dark-card border border-dark-border text-slate-100 placeholder-slate-500 focus:outline-none focus:border-primary-500/50 focus:shadow-sm-glow transition"
                />
              </div>
            ))}
          </div>

          {/* Message Alert */}
          {message && (
            <div
              className={`mt-4 p-3 rounded-lg flex items-center gap-2 text-sm animate-fade-in ${
                messageType === 'success'
                  ? 'bg-green-500/10 border border-green-500/30 text-green-300'
                  : messageType === 'error'
                  ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                  : 'bg-blue-500/10 border border-blue-500/30 text-blue-300'
              }`}
            >
              {messageType === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              {message}
            </div>
          )}

          <button
            type="submit"
            className="mt-6 w-full btn-primary flex items-center justify-center gap-2"
          >
            <Plus size={20} />
            {selectedId ? 'Update Customer' : 'Save Customer'}
          </button>

          {selectedId && (
            <button
              type="button"
              onClick={() => {
                setForm(initialForm);
                setSelectedId(null);
                setMessage('');
              }}
              className="mt-3 w-full btn-secondary"
            >
              Cancel Edit
            </button>
          )}
        </form>

        {/* Table Section */}
        <div className="card-gradient rounded-2xl overflow-hidden">
          <div className="border-b border-dark-border bg-dark-bg/50 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-100">Customer List</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-dark-border text-left text-sm">
              <thead className="bg-dark-bg/50">
                <tr>
                  <th className="px-6 py-4 font-medium text-slate-300">Name</th>
                  <th className="px-6 py-4 font-medium text-slate-300">Email</th>
                  <th className="px-6 py-4 font-medium text-slate-300">Phone</th>
                  <th className="px-6 py-4 font-medium text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-slate-400">
                      No customers found. Add one to get started!
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer._id} className="hover:bg-dark-bg/50 transition">
                      <td className="px-6 py-4 font-medium text-slate-100">{customer.fullName}</td>
                      <td className="px-6 py-4 text-slate-400">{customer.email}</td>
                      <td className="px-6 py-4 text-slate-400">{customer.phone}</td>
                      <td className="px-6 py-4 space-x-2 flex">
                        <button
                          type="button"
                          onClick={() => editCustomer(customer)}
                          className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 hover:bg-blue-500/30 transition"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCustomer(customer._id)}
                          className="p-2 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 hover:bg-red-500/30 transition"
                          title="Delete"
                        >
                          <Trash2 size={16} />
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
    </div>
  );
}

export default CustomersPage;
