import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ArrowRight, Play, Trash2, Database } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface SQLEditorSectionProps {
  onBack: () => void;
}

export default function SQLEditorSection({ onBack }: SQLEditorSectionProps) {
  const [sqlQuery, setSqlQuery] = useState('');
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);

  const executeQuery = async () => {
    if (!sqlQuery.trim()) {
      toast.error('الرجاء إدخال استعلام SQL');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        query: sqlQuery
      });

      if (error) throw error;

      setResults(data);
      setQueryHistory(prev => [sqlQuery, ...prev.slice(0, 9)]);
      toast.success('تم تنفيذ الاستعلام بنجاح');
    } catch (error: any) {
      toast.error(error.message || 'فشل تنفيذ الاستعلام');
      setResults({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const commonQueries = [
    { label: 'عرض جميع الأصناف', query: 'SELECT * FROM items;' },
    { label: 'عرض جميع العملاء', query: 'SELECT * FROM customers;' },
    { label: 'عرض جميع الأقساط', query: 'SELECT * FROM installments;' },
    { label: 'إحصائيات الأقساط', query: 'SELECT status, COUNT(*) as count, SUM(amount) as total FROM installments GROUP BY status;' },
    { label: 'أقساط العملاء', query: 'SELECT c.name, COUNT(i.id) as installments, SUM(i.amount) as total FROM customers c LEFT JOIN installments i ON c.id = i.customer_id GROUP BY c.id, c.name;' },
  ];

  return (
    <div className="animate-fadeIn">
      {/* Hero Card */}
      <div
        className="card-neo mb-6 min-h-[200px] flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=1200&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-50"></div>
        <div className="relative z-10 text-center text-white">
          <Database size={48} className="mx-auto mb-3" />
          <h2 className="text-3xl font-black mb-2">محرر SQL</h2>
          <p className="text-white text-opacity-90">تنفيذ استعلامات مخصصة على قاعدة البيانات</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-6">
        <Button variant="outline" onClick={onBack} className="border-2">
          <ArrowRight className="ml-2" size={18} />
          العودة
        </Button>
      </div>

      {/* Common Queries */}
      <div className="card-neo mb-6">
        <h3 className="text-xl font-bold mb-4">استعلامات شائعة</h3>
        <div className="grid gap-2">
          {commonQueries.map((item, index) => (
            <Button
              key={index}
              variant="outline"
              onClick={() => setSqlQuery(item.query)}
              className="justify-start border-2 text-right"
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {/* SQL Editor */}
      <div className="card-neo mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">محرر الاستعلامات</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSqlQuery('');
              setResults(null);
            }}
            className="border-2"
          >
            <Trash2 size={16} className="ml-2" />
            مسح
          </Button>
        </div>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="sqlQuery">استعلام SQL</Label>
            <textarea
              id="sqlQuery"
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              className="input-neo mt-1 w-full min-h-[150px] font-mono text-sm"
              placeholder="SELECT * FROM items WHERE name LIKE '%منتج%';"
              dir="ltr"
            />
          </div>
          
          <Button
            onClick={executeQuery}
            disabled={loading}
            className="btn-primary w-full"
          >
            <Play className="ml-2" size={18} />
            {loading ? 'جاري التنفيذ...' : 'تنفيذ الاستعلام'}
          </Button>
        </div>
      </div>

      {/* Query History */}
      {queryHistory.length > 0 && (
        <div className="card-neo mb-6">
          <h3 className="text-xl font-bold mb-4">سجل الاستعلامات</h3>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {queryHistory.map((query, index) => (
              <button
                key={index}
                onClick={() => setSqlQuery(query)}
                className="w-full text-right p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-2 border-transparent hover:border-primary"
              >
                <code className="text-sm text-gray-700 dark:text-gray-300 font-mono break-all" dir="ltr">
                  {query}
                </code>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="card-neo">
          <h3 className="text-xl font-bold mb-4">النتائج</h3>
          
          {results.error ? (
            <div className="p-4 bg-red-50 dark:bg-red-900 border-2 border-red-500 rounded-lg">
              <p className="text-red-700 dark:text-red-200 font-bold">خطأ:</p>
              <pre className="text-sm mt-2 text-red-600 dark:text-red-300 whitespace-pre-wrap">
                {results.error}
              </pre>
            </div>
          ) : Array.isArray(results) ? (
            results.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400">لا توجد نتائج</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800">
                      {Object.keys(results[0]).map((key) => (
                        <th
                          key={key}
                          className="p-3 text-right border-2 border-gray-300 dark:border-gray-600 font-bold"
                        >
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((row, rowIndex) => (
                      <tr
                        key={rowIndex}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {Object.values(row).map((value: any, colIndex) => (
                          <td
                            key={colIndex}
                            className="p-3 border-2 border-gray-200 dark:border-gray-700"
                          >
                            {value === null ? (
                              <span className="text-gray-400 italic">null</span>
                            ) : typeof value === 'object' ? (
                              <pre className="text-xs">{JSON.stringify(value, null, 2)}</pre>
                            ) : (
                              String(value)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                  عدد النتائج: {results.length}
                </p>
              </div>
            )
          ) : (
            <div className="p-4 bg-green-50 dark:bg-green-900 border-2 border-green-500 rounded-lg">
              <pre className="text-sm text-green-700 dark:text-green-200 whitespace-pre-wrap">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
