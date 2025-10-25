

'use client';

import { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import type { Employee, KpiDefinition, User, PerformanceReview } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { submitPerformanceReview, getReviewsForEmployee } from '@/actions/performance';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';

const getOverallScore = (scores: Record<string, number>, kpis: KpiDefinition[]) => {
  if (kpis.length === 0) return 0;
  const totalScore = kpis.reduce((sum, kpi) => sum + (scores[kpi.id] || 0), 0);
  return totalScore / kpis.length;
};

export default function TeamReviewClientPage({
  reviewer,
  teamMembers,
  kpiDefinitions,
}: {
  reviewer: User;
  teamMembers: Employee[];
  kpiDefinitions: KpiDefinition[];
}) {
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState('');
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const [existingReview, setExistingReview] = useState<PerformanceReview | null>(null);

  const selectedMember = useMemo(() => teamMembers.find(m => m.id === selectedMemberId), [teamMembers, selectedMemberId]);

  // Fetch existing review when member or period changes
  useMemo(() => {
    if (selectedMemberId && period) {
        getReviewsForEmployee(selectedMemberId, period).then(reviews => {
            const reviewByCurrentReviewer = reviews.find(r => r.reviewerId === reviewer.id);
            if (reviewByCurrentReviewer) {
                setExistingReview(reviewByCurrentReviewer);
                setScores(reviewByCurrentReviewer.scores);
                setComments(reviewByCurrentReviewer.comments || '');
            } else {
                setExistingReview(null);
                setScores({});
                setComments('');
            }
        });
    }
  }, [selectedMemberId, period, reviewer.id]);

  const handleScoreChange = (kpiId: string, value: number[]) => {
    setScores(prev => ({ ...prev, [kpiId]: value[0] }));
  };

  const handleSubmit = () => {
    if (!selectedMember) {
      toast({ variant: 'destructive', title: 'Error', description: 'Pilih anggota tim terlebih dahulu.' });
      return;
    }
    
    if (kpiDefinitions.some(kpi => scores[kpi.id] === undefined)) {
        toast({ variant: 'destructive', title: 'Error', description: 'Mohon berikan nilai untuk semua KPI.' });
        return;
    }

    startTransition(async () => {
      try {
        const overallScore = getOverallScore(scores, kpiDefinitions);
        await submitPerformanceReview({
          revieweeId: selectedMember.id,
          reviewerId: reviewer.id,
          reviewerName: reviewer.name,
          reviewerRole: reviewer.reviewerRole!,
          period,
          scores,
          overallScore,
          comments,
        });

        toast({ title: 'Sukses!', description: 'Penilaian kinerja berhasil dikirim.' });
        setSelectedMemberId(''); // Reset form
        setScores({});
        setComments('');
        router.refresh();

      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal mengirim penilaian.' });
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Penilaian Kinerja Tim</CardTitle>
            <CardDescription>
              Anda menilai sebagai: <span className="font-bold">{reviewer.reviewerRole}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="space-y-2">
              <Label>Periode Penilaian</Label>
              <Input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Pilih Anggota Tim</Label>
              <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                <SelectTrigger><SelectValue placeholder="Pilih karyawan..." /></SelectTrigger>
                <SelectContent>
                  {teamMembers.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                  ))}
                   {teamMembers.length === 0 && <p className="p-2 text-sm text-muted-foreground">Tidak ada anggota tim.</p>}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        {existingReview && (
            <Alert className="mt-4">
                <AlertTitle>Penilaian Sudah Ada</AlertTitle>
                <AlertDescription>
                    Anda sudah memberikan penilaian untuk karyawan ini pada periode {period}. Mengirim lagi akan menimpa data sebelumnya.
                </AlertDescription>
            </Alert>
        )}
      </div>

      <div className="lg:col-span-2">
        {selectedMember ? (
          <Card>
            <CardHeader>
              <CardTitle>Formulir Penilaian: {selectedMember.name}</CardTitle>
              <CardDescription>Jabatan: {selectedMember.position}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              {kpiDefinitions.map(kpi => (
                <div key={kpi.id} className="space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <Label htmlFor={kpi.id}>{kpi.name}</Label>
                      <p className="text-xs text-muted-foreground">{kpi.description}</p>
                    </div>
                    <span className="text-sm font-bold w-12 text-center rounded-md bg-primary text-primary-foreground">
                      {scores[kpi.id] || 0}
                    </span>
                  </div>
                  <Slider
                    id={kpi.id}
                    defaultValue={[scores[kpi.id] || 50]}
                    max={100}
                    step={1}
                    onValueChange={(value) => handleScoreChange(kpi.id, value)}
                  />
                </div>
              ))}
               <div className="space-y-2">
                 <Label htmlFor="comments">Komentar & Catatan</Label>
                <Textarea id="comments" value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Berikan feedback konstruktif..." />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSubmit} disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Kirim Penilaian
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="flex items-center justify-center h-full min-h-[300px]">
            <p className="text-center text-muted-foreground">Pilih anggota tim untuk memulai penilaian.</p>
          </Card>
        )}
      </div>
    </div>
  );
}
