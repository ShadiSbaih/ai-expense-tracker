import { useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import type { Budget, BudgetPeriod, Category } from '../api/models.ts';
import { useCreateBudgetMutation, useUpdateBudgetMutation } from '../api/hooks.ts';
import { getErrorMessage } from '../utils/errors.ts';
import Input from './ui/Input.tsx';
import Select from './ui/Select.tsx';
import Button from './ui/Button.tsx';

interface Props { initial?: Budget | null; categories: Category[]; onSaved: () => void; onCancel: () => void }

const BudgetForm = ({ initial, categories, onSaved, onCancel }: Props) => {
    const createBudget = useCreateBudgetMutation();
    const updateBudget = useUpdateBudgetMutation();
    const [form, setForm] = useState<{ categoryId: string | number; amount: string | number; period: BudgetPeriod }>({
        categoryId: initial?.category_id || '',
        amount: initial?.amount || '',
        period: initial?.period || 'monthly',
    });
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (initial) {
                await updateBudget.mutateAsync({ id: initial.id, input: {
                    amount: Number(form.amount),
                    period: form.period,
                } });
                toast.success('Budget updated');
            } else {
                await createBudget.mutateAsync({
                    categoryId: Number(form.categoryId),
                    amount: Number(form.amount),
                    period: form.period,
                });
                toast.success('Budget created');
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
            {!initial && (
                <Select
                    label="Category"
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </Select>
            )}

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
                label="Period"
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value as BudgetPeriod })}
            >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
            </Select>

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

export default BudgetForm;
