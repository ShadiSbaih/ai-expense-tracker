import { useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import type { Category, Transaction } from '../api/models.ts';
import { useCreateTransactionMutation, useUpdateTransactionMutation } from '../api/hooks.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { todayDateString } from '../utils/format.ts';
import Input from './ui/Input.tsx';
import Select from './ui/Select.tsx';
import Textarea from './ui/Textarea.tsx';
import Button from './ui/Button.tsx';

interface Props { initial?: Transaction | null; categories: Category[]; onSaved: () => void; onCancel: () => void }

const TransactionForm = ({ initial, categories, onSaved, onCancel }: Props) => {
    const createTransaction = useCreateTransactionMutation();
    const updateTransaction = useUpdateTransactionMutation();
    const [form, setForm] = useState<{
        type: Transaction['type'];
        amount: string | number;
        categoryId: string | number;
        description: string;
        notes: string;
        transactionDate: string;
    }>({
        type: initial?.type || 'expense',
        amount: initial?.amount || '',
        categoryId: initial?.category_id || '',
        description: initial?.description || '',
        notes: initial?.notes || '',
        transactionDate:
            initial?.transaction_date?.split('T')[0] || todayDateString(),
    });
    const [saving, setSaving] = useState(false);

    const filteredCategories = categories.filter((c) => c.type === form.type);

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                type: form.type,
                amount: Number(form.amount),
                categoryId: form.categoryId ? Number(form.categoryId) : null,
                description: form.description || null,
                notes: form.notes || null,
                transactionDate: form.transactionDate,
            };
            if (initial) {
                await updateTransaction.mutateAsync({ id: initial.id, input: payload });
                toast.success('Transaction updated');
            } else {
                await createTransaction.mutateAsync(payload);
                toast.success('Transaction added');
            }
            onSaved();
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to save'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'expense', categoryId: '' })}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition ${
                        form.type === 'expense'
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                    Expense
                </button>
                <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'income', categoryId: '' })}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition ${
                        form.type === 'income'
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                    Income
                </button>
            </div>

            <Input
                label="Amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />

            <Select
                label="Category"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
                <option value="">Uncategorized</option>
                {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.name}
                    </option>
                ))}
            </Select>

            <Input
                label="Description"
                placeholder="e.g. Coffee at Starbucks"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <Input
                label="Date"
                type="date"
                required
                value={form.transactionDate}
                onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
            />

            <Textarea
                label="Notes (optional)"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />

            <div className="flex gap-2 justify-end pt-2">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save'}
                </Button>
            </div>
        </form>
    );
};

export default TransactionForm;
