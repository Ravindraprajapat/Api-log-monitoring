import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MdClose } from 'react-icons/md';
import { apiService } from '../services/api';
import toast from 'react-hot-toast';

const defaultForm = { name: '', url: '', interval: 30, timeout: 5000, environment: 'production', tags: '' };

export default function ApiModal({ api, onClose, onSave }) {
  const [form, setForm] = useState(api ? { ...api, tags: api.tags?.join(', ') || '' } : defaultForm);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [] };
      const res = api ? await apiService.update(api._id, payload) : await apiService.create(payload);
      toast.success(api ? 'API updated!' : 'API added!');
      onSave(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save API');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
          className="glass-card w-full max-w-md p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-semibold text-lg">{api ? 'Edit API' : 'Add New API'}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-white"><MdClose className="text-xl" /></button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-gray-400 text-sm mb-1 block">API Name *</label>
              <input className="input-field" placeholder="Payment Service" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="text-gray-400 text-sm mb-1 block">API URL *</label>
              <input className="input-field" placeholder="https://api.example.com/health" value={form.url}
                onChange={e => setForm(p => ({ ...p, url: e.target.value }))} required type="url" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Interval (sec)</label>
                <input className="input-field" type="number" min="10" max="300" value={form.interval}
                  onChange={e => setForm(p => ({ ...p, interval: parseInt(e.target.value) }))} />
              </div>
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Timeout (ms)</label>
                <input className="input-field" type="number" min="1000" max="30000" value={form.timeout}
                  onChange={e => setForm(p => ({ ...p, timeout: parseInt(e.target.value) }))} />
              </div>
            </div>
            <div>
              <label className="text-gray-400 text-sm mb-1 block">Environment</label>
              <select className="input-field" value={form.environment}
                onChange={e => setForm(p => ({ ...p, environment: e.target.value }))}>
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-sm mb-1 block">Tags (comma separated)</label>
              <input className="input-field" placeholder="payments, critical, v2" value={form.tags}
                onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
                {loading ? 'Saving...' : api ? 'Update API' : 'Add API'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
