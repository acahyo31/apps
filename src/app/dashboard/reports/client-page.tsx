
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { Employee, Site } from '@/lib/types';
import { Progress } from '@/components/ui/progress';

const kpiMetrics = [
  { id: 'kualitasKerja', label: 'Kualitas Kerja' },
  { id: 'kuantitasKerja', label: 'Kuantitas Kerja' },
  { id: 'ketepatanWaktu', label: 'Ketepatan Waktu' },
  { id: 'kehadiran', label: 'Kehadiran & Disiplin' },
  { id: 'inisiatif', label: 'Inisiatif & Kreativitas' },
  { id: 'kerjasama', label: 'Kerjasama Tim' },
];

const getPerformanceSummary = (score: number) => {
  if (score >= 90) return { level: 'Sangat Baik', description: 'Kinerja melampaui ekspektasi di semua area utama.' };
  if (score >= 75) return { level: 'Baik', description: 'Kinerja memenuhi dan terkadang melampaui ekspektasi.' };
  if (score >= 60) return { level: 'Cukup', description: 'Kinerja memenuhi ekspektasi minimum. Ada ruang untuk perbaikan.' };
  if (score >= 40) return { level: 'Kurang', description: 'Kinerja di bawah ekspektasi. Perlu perhatian dan perbaikan segera.' };
  return { level: 'Sangat Kurang', description: 'Kinerja jauh di bawah ekspektasi. Diperlukan intervensi dan rencana pengembangan.' };
};

export default function PerformanceReviewClientPage({
  employees,
  sites
}: {
  employees: Employee[];
  sites: Site[];
}) {
  const [siteFilter, setSiteFilter] = useState('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>(() =>
    kpiMetrics.reduce((acc, metric) => ({ ...acc, [metric.id]: 50 }), {})
  );
  const [evaluationResult, setEvaluationResult] = useState<{ overallScore: number; summary: { level: string; description: string } } | null>(null);

  const filteredEmployees = useMemo(() => {
    if (siteFilter === 'all') return [];
    return employees.filter(e => e.siteLocation === sites.find(s => s.id === siteFilter)?.name);
  }, [employees, siteFilter, sites]);

  const handleScoreChange = (id: string, value: number[]) => {
    setScores(prev => ({ ...prev, [id]: value[0] }));
  };

  const handleEvaluate = () => {
    const totalScore = kpiMetrics.reduce((sum, metric) => sum + scores[metric.id], 0);
    const overallScore = totalScore / kpiMetrics.length;
    const summary = getPerformanceSummary(overallScore);
    setEvaluationResult({ overallScore, summary });
  };
  
  const handleEmployeeChange = (employeeId: string) => {
    setSelectedEmployeeId(employeeId);
    setEvaluationResult(null); // Reset result when employee changes
    setScores(kpiMetrics.reduce((acc, metric) => ({ ...acc, [metric.id]: 50 }), {})); // Reset scores
  }

  const chartData = kpiMetrics.map(metric => ({
    name: metric.label,
    score: scores[metric.id],
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Penilaian Kinerja Karyawan</CardTitle>
            <CardDescription>Pilih karyawan dan berikan nilai untuk setiap indikator KPI.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="siteFilter">Filter Proyek</Label>
              <Select value={siteFilter} onValueChange={setSiteFilter}>
                <SelectTrigger id="siteFilter"><SelectValue placeholder="Pilih Proyek" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Pilih Proyek...</SelectItem>
                  {sites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="employee">Pilih Karyawan</Label>
              <Select onValueChange={handleEmployeeChange} value={selectedEmployeeId || ''} disabled={siteFilter === 'all'}>
                <SelectTrigger id="employee"><SelectValue placeholder="Pilih Karyawan" /></SelectTrigger>
                <SelectContent>
                  {filteredEmployees.map(emp => <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        
        {selectedEmployeeId && (
          <Card>
            <CardHeader><CardTitle>Indikator Penilaian</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              {kpiMetrics.map(metric => (
                <div key={metric.id} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor={metric.id}>{metric.label}</Label>
                    <span className="text-sm font-bold w-12 text-center rounded-md bg-primary text-primary-foreground">{scores[metric.id]}</span>
                  </div>
                  <Slider
                    id={metric.id}
                    defaultValue={[scores[metric.id]]}
                    max={100}
                    step={1}
                    onValueChange={(value) => handleScoreChange(metric.id, value)}
                  />
                </div>
              ))}
              <Button onClick={handleEvaluate} className="w-full">
                Lihat Hasil Penilaian
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="lg:col-span-2">
        {evaluationResult ? (
          <Card>
            <CardHeader>
              <CardTitle>Hasil Penilaian Kinerja</CardTitle>
              <CardDescription>Untuk karyawan: <strong>{employees.find(e => e.id === selectedEmployeeId)?.name}</strong></CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center p-6 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">Skor Akhir</p>
                <p className="text-6xl font-bold tracking-tighter">{evaluationResult.overallScore.toFixed(1)}</p>
                <Progress value={evaluationResult.overallScore} className="mt-2" />
              </div>
              <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{evaluationResult.summary.level}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{evaluationResult.summary.description}</p>
                </CardContent>
              </Card>
              <div>
                <h3 className="font-semibold mb-4">Rincian Skor per Indikator</h3>
                 <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData} layout="vertical" margin={{ left: 30, right: 30 }}>
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis type="category" dataKey="name" width={100} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                            return (
                                <div className="rounded-lg border bg-background p-2 shadow-sm">
                                    <p className="font-bold">{`${payload[0].payload.name}: ${payload[0].value}`}</p>
                                </div>
                            );
                        }
                        return null;
                    }}/>
                    <Bar dataKey="score" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center text-muted-foreground">
              <p>Pilih karyawan dan berikan nilai untuk melihat hasil penilaian.</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
