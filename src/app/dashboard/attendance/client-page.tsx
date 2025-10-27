

'use client';

import { useState, useEffect, useMemo, useRef, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Download, Upload, PlusCircle, Trash2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getAttendanceByPeriod, saveAttendanceRecordsBatch, importAttendanceRecords } from '@/actions/attendance';
import type { EmployeeWithPosition, AttendanceRecord, AppSettings, Site, OtherDeduction } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useUser } from '@/contexts/user-context';

type AttendanceData = {
    [employeeId: string]: {
        attendanceByPosition?: Record<string, number>;
        overtimeByPosition?: Record<string, number>;
        potonganIdCard?: number;
        potonganSimper?: number;
        potonganDenda?: number;
        potonganPph?: number;
        bonus?: number;
        otherDeductions?: OtherDeduction[];
    }
}

export default function AttendanceClientPage({
  employees,
  initialAttendance,
  settings,
  assignedSites,
  initialProjectId,
}: {
  employees: EmployeeWithPosition[];
  initialAttendance: AttendanceRecord[];
  settings: AppSettings;
  assignedSites?: Site[];
  initialProjectId?: string;
}) {
  const router = useRouter();
  const user = useUser();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [projectFilter, setProjectFilter] = useState(initialProjectId || 'all');
  const [nameFilter, setNameFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('all');

  const [attendanceData, setAttendanceData] = useState<AttendanceData>({});
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSaving, startSaving] = useTransition();
  const [isImporting, startImportTransition] = useTransition();

  const lang = settings.language || 'id';

  const T = useMemo(() => ({
      title: lang === 'id' ? 'Input Absensi Karyawan' : 'Employee Attendance Input',
      description: lang === 'id' ? 'Masukkan jumlah kehadiran, lembur, dan potongan untuk setiap karyawan.' : 'Enter attendance, overtime, and deductions for each employee.',
      filterByProject: lang === 'id' ? 'Filter Proyek' : 'Filter by project',
      filterByPosition: lang === 'id' ? 'Filter Jabatan' : 'Filter by position',
      allProjects: lang === 'id' ? 'Semua Proyek' : 'All Projects',
      allPositions: lang === 'id' ? 'Semua Jabatan' : 'All Positions',
      searchName: lang === 'id' ? 'Cari nama...' : 'Search name...',
      import: lang === 'id' ? 'Impor' : 'Import',
      export: lang === 'id' ? 'Ekspor' : 'Export',
      saveAll: lang === 'id' ? 'Simpan Semua Perubahan' : 'Save All Changes',
      employee: lang === 'id' ? 'Karyawan' : 'Employee',
      attendance: lang === 'id' ? 'Kehadiran' : 'Attendance',
      overtime: lang === 'id' ? 'Lembur' : 'Overtime',
      totalOvertime: lang === 'id' ? 'Total Lembur' : 'Total Overtime',
      bonus: lang === 'id' ? 'Bonus' : 'Bonus',
      idCardDeduction: lang === 'id' ? 'Potongan ID Card' : 'ID Card Deduction',
      simperDeduction: lang === 'id' ? 'Potongan SIMPER' : 'SIMPER Deduction',
      fineDeduction: lang === 'id' ? 'Potongan Denda' : 'Fine Deduction',
      pphDeduction: lang === 'id' ? 'Potongan PPh' : 'PPh Deduction',
      otherDeductions: lang === 'id' ? 'Potongan Lainnya' : 'Other Deductions',
      addDeduction: lang === 'id' ? 'Tambah Potongan' : 'Add Deduction',
      noData: lang === 'id' ? 'Tidak ada data karyawan ditemukan untuk filter ini.' : 'No employee data found for this filter.',
      fetchError: lang === 'id' ? 'Gagal mengambil data absensi untuk periode yang dipilih.' : 'Failed to fetch attendance data for the selected period.',
      saveSuccess: lang === 'id' ? 'Data absensi untuk {count} karyawan telah disimpan.' : 'Attendance data for {count} employees has been saved.',
      saveError: lang === 'id' ? 'Gagal menyimpan data absensi.' : 'Failed to save attendance data.',
      exportSuccess: lang === 'id' ? 'Data absensi telah diekspor.' : 'Attendance data has been exported.',
      importSuccess: lang === 'id' ? 'Data absensi telah berhasil diimpor.' : 'Attendance data has been imported successfully.',
      importError: lang === 'id' ? 'Gagal menyimpan data yang diimpor ke database.' : 'Failed to save imported data to the database.',
      fileReadError: lang === 'id' ? 'Gagal membaca file Excel.' : 'Failed to read the Excel file.',
      saved: lang === 'id' ? 'Tersimpan!' : 'Saved!',
      error: lang === 'id' ? 'Error' : 'Error',
      importErrorTitle: lang === 'id' ? 'Gagal Impor' : 'Import Error',
      success: lang === 'id' ? 'Sukses!' : 'Success!',

  }), [lang]);

  
  const handleProjectFilterChange = (projectId: string) => {
    setProjectFilter(projectId);
    setPositionFilter('all'); // Reset position filter when project changes
    const params = new URLSearchParams(window.location.search);
    params.set('projectId', projectId);
    router.push(`/dashboard/attendance?${params.toString()}`);
  };

  const positionsForFilter = useMemo(() => {
    const employeesInProject = employees.filter(emp => {
      if (!assignedSites || projectFilter === 'all') return true;
      const selectedSite = assignedSites.find(site => site.id === projectFilter);
      return emp.siteLocation === selectedSite?.name;
    });

    const positionSet = new Set<string>();
    employeesInProject.forEach(emp => {
      emp.positions?.forEach(pos => positionSet.add(pos));
    });
    return Array.from(positionSet).sort();
  }, [employees, projectFilter, assignedSites]);

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
        const selectedSite = assignedSites?.find(site => site.id === projectFilter);
        const matchesProject = !assignedSites || projectFilter === 'all' || emp.siteLocation === selectedSite?.name;
        const matchesName = nameFilter === '' || emp.name.toLowerCase().includes(nameFilter.toLowerCase());
        const matchesPosition = positionFilter === 'all' || emp.positions?.includes(positionFilter);
        return matchesProject && matchesName && matchesPosition;
    });
  }, [employees, projectFilter, assignedSites, nameFilter, positionFilter]);

  useEffect(() => {
    // Populate initial state from fetched records
    const initialData: AttendanceData = {};
    initialAttendance.forEach(record => {
        initialData[record.employeeId] = {
            attendanceByPosition: record.attendanceByPosition,
            overtimeByPosition: record.overtimeByPosition,
            potonganIdCard: record.potonganIdCard,
            potonganSimper: record.potonganSimper,
            potonganDenda: record.potonganDenda,
            potonganPph: record.potonganPph,
            bonus: record.bonus,
            otherDeductions: record.otherDeductions || [],
        };
    });
    setAttendanceData(initialData);
  }, [initialAttendance]);

  const handlePeriodChange = async (newPeriod: string) => {
    setPeriod(newPeriod);
    setIsLoading(true);
    try {
        const filterOptions = (assignedSites && projectFilter !== 'all') 
            ? { siteId: projectFilter } 
            : {};
        
        const records = await getAttendanceByPeriod(newPeriod, filterOptions);
        const newData: AttendanceData = {};
        records.forEach(record => {
            newData[record.employeeId] = {
                attendanceByPosition: record.attendanceByPosition,
                overtimeByPosition: record.overtimeByPosition,
                potonganIdCard: record.potonganIdCard,
                potonganSimper: record.potonganSimper,
                potonganDenda: record.potonganDenda,
                potonganPph: record.potonganPph,
                bonus: record.bonus,
                otherDeductions: record.otherDeductions || [],
            };
        });
        setAttendanceData(newData);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: T.error,
            description: T.fetchError,
        });
    } finally {
        setIsLoading(false);
    }
  };

  const handleInputChange = (employeeId: string, field: keyof AttendanceData[string], value: string) => {
      const numericValue = value === '' ? undefined : Number(value);
      setAttendanceData(prev => ({
          ...prev,
          [employeeId]: {
              ...prev[employeeId],
              [field]: numericValue
          }
      }));
  };
  
  const handlePerPositionInputChange = (
    employeeId: string,
    positionName: string,
    field: 'attendanceByPosition' | 'overtimeByPosition',
    value: string
  ) => {
      const numericValue = value === '' ? undefined : Number(value);
      setAttendanceData(prev => {
          const employeeData = prev[employeeId] || {};
          const positionData = employeeData[field] || {};
          return {
              ...prev,
              [employeeId]: {
                  ...employeeData,
                  [field]: {
                      ...positionData,
                      [positionName]: numericValue
                  }
              }
          };
      });
  };

  const handleOtherDeductionChange = (employeeId: string, index: number, field: 'description' | 'amount', value: string | number) => {
    setAttendanceData(prev => {
      const currentDeductions = prev[employeeId]?.otherDeductions || [];
      const updatedDeductions = [...currentDeductions];
      updatedDeductions[index] = { ...updatedDeductions[index], [field]: value };
      return {
        ...prev,
        [employeeId]: {
          ...prev[employeeId],
          otherDeductions: updatedDeductions
        }
      };
    });
  };

  const addOtherDeduction = (employeeId: string) => {
    setAttendanceData(prev => {
      const currentDeductions = prev[employeeId]?.otherDeductions || [];
      return {
        ...prev,
        [employeeId]: {
          ...prev[employeeId],
          otherDeductions: [...currentDeductions, { description: '', amount: 0 }]
        }
      };
    });
  };

  const removeOtherDeduction = (employeeId: string, index: number) => {
    setAttendanceData(prev => {
      const currentDeductions = prev[employeeId]?.otherDeductions || [];
      const updatedDeductions = currentDeductions.filter((_, i) => i !== index);
      return {
        ...prev,
        [employeeId]: {
          ...prev[employeeId],
          otherDeductions: updatedDeductions
        }
      };
    });
  };

  const handleSaveAll = () => {
    if (!user) return;
    
    const recordsToSave = filteredEmployees.map(emp => {
        const data = attendanceData[emp.id] || {};
        return {
            employeeId: emp.id,
            employeeName: emp.name,
            period: period,
            ...data
        };
    }).filter(record => Object.keys(record).length > 3); // Filter out empty records

    if (recordsToSave.length === 0) {
        toast({
            title: "Tidak ada perubahan",
            description: "Tidak ada data baru atau perubahan untuk disimpan.",
        });
        return;
    }

    startSaving(async () => {
      const result = await saveAttendanceRecordsBatch(recordsToSave, { id: user.id, name: user.name, role: user.role });
      if (result.success) {
        toast({
          title: T.success,
          description: T.saveSuccess.replace('{count}', recordsToSave.length.toString()),
        });
      } else {
        toast({
          variant: 'destructive',
          title: T.error,
          description: T.saveError,
        });
      }
    });
  };


  const handleExport = () => {
    toast({
        title: 'Info',
        description: 'Export with multiple positions is a complex feature and will be implemented later.',
    });
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
     toast({
        title: 'Info',
        description: 'Import with multiple positions is a complex feature and will be implemented later.',
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Placeholder for now
  };


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <CardTitle>{T.title}</CardTitle>
            <CardDescription>
              {T.description}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end gap-2">
              {assignedSites && assignedSites.length > 0 && (
                   <div className="flex-grow">
                      <Label className="text-xs">{T.filterByProject}</Label>
                      <Select value={projectFilter} onValueChange={handleProjectFilterChange}>
                          <SelectTrigger className="w-full md:w-[180px]">
                              <SelectValue placeholder={T.filterByProject} />
                          </SelectTrigger>
                          <SelectContent>
                              <SelectItem value="all">{T.allProjects}</SelectItem>
                              {assignedSites.map((site) => (
                                  <SelectItem key={site.id} value={site.id}>
                                      {site.name}
                                  </SelectItem>
                              ))}
                          </SelectContent>
                      </Select>
                   </div>
              )}
               <div className="flex-grow">
                 <Label className="text-xs">{T.filterByPosition}</Label>
                  <Select value={positionFilter} onValueChange={setPositionFilter}>
                      <SelectTrigger className="w-full md:w-[180px]">
                          <SelectValue placeholder={T.filterByPosition} />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="all">{T.allPositions}</SelectItem>
                          {positionsForFilter.map((pos) => (
                              <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
              </div>
              <div className="flex-grow">
                <Label className="text-xs">Periode</Label>
                <Input
                  id="period"
                  type="month"
                  value={period}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  className="w-full md:w-auto"
                />
              </div>
            </div>
             <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder={T.searchName}
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="w-full md:w-[200px]"
                />
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".xlsx, .xls"
                    disabled={true}
                  />
                <Button variant="outline" onClick={handleImportClick} disabled={true}>
                  {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  {T.import}
                </Button>
                <Button variant="outline" onClick={handleExport} disabled={true}>
                  <Download className="mr-2 h-4 w-4" />
                  {T.export}
                </Button>
                <Button onClick={handleSaveAll} disabled={isSaving}>
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {T.saveAll}
                </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
        {isLoading ? (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        ) : (
        <Table className="min-w-max">
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 bg-card min-w-[250px]">{T.employee}</TableHead>
              <TableHead>{T.attendance}</TableHead>
              <TableHead>{T.overtime}</TableHead>
              <TableHead>{T.totalOvertime}</TableHead>
              <TableHead className="min-w-[150px]">{T.bonus}</TableHead>
              <TableHead className="min-w-[150px]">{T.idCardDeduction}</TableHead>
              <TableHead className="min-w-[150px]">{T.simperDeduction}</TableHead>
              <TableHead className="min-w-[150px]">{T.fineDeduction}</TableHead>
              <TableHead className="min-w-[150px]">{T.pphDeduction}</TableHead>
              <TableHead className="min-w-[250px]">{T.otherDeductions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((emp) => {
                const totalOvertime = Object.values(attendanceData[emp.id]?.overtimeByPosition || {}).reduce((sum, hours) => sum + (hours || 0), 0);
                
                const dailyPositions = emp.positionDetails?.filter(p => p.salaryType === 'harian' || p.salaryType === 'jam') || [];
                const monthlyPositions = emp.positionDetails?.filter(p => p.salaryType === 'bulanan' || p.salaryType === 'direksi') || [];
                const hasAnyPositions = dailyPositions.length > 0 || monthlyPositions.length > 0;
                
                return (
                <TableRow key={emp.id} className="align-top">
                  <TableCell className="sticky left-0 bg-card font-medium">
                      <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={emp.avatar} alt={emp.name} />
                            <AvatarFallback>{emp.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>{emp.name}</div>
                      </div>
                  </TableCell>
                  <TableCell>
                    {hasAnyPositions ? (
                      <div className="space-y-2">
                        {monthlyPositions.map(posDetail => (
                          <div key={posDetail.id} className="space-y-1">
                            <Label htmlFor={`${emp.id}-${posDetail.name}-attendance`} className="text-xs font-normal">{posDetail.name} (hari)</Label>
                            <Input
                              id={`${emp.id}-${posDetail.name}-attendance`}
                              type="number"
                              placeholder="e.g. 26"
                              max="30"
                              value={attendanceData[emp.id]?.attendanceByPosition?.[posDetail.name] ?? ''}
                              onChange={(e) => handlePerPositionInputChange(emp.id, posDetail.name, 'attendanceByPosition', e.target.value)}
                              className="h-8 w-24"
                            />
                          </div>
                        ))}
                        {dailyPositions.map(posDetail => (
                          <div key={posDetail.id} className="space-y-1">
                            <Label htmlFor={`${emp.id}-${posDetail.name}-attendance`} className="text-xs font-normal">{posDetail.name} (hari)</Label>
                            <Input
                              id={`${emp.id}-${posDetail.name}-attendance`}
                              type="number"
                              placeholder="e.g. 22"
                              value={attendanceData[emp.id]?.attendanceByPosition?.[posDetail.name] ?? ''}
                              onChange={(e) => handlePerPositionInputChange(emp.id, posDetail.name, 'attendanceByPosition', e.target.value)}
                              className="h-8 w-24"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-xs text-center">-</p>
                    )}
                  </TableCell>
                  <TableCell>
                    {dailyPositions.length > 0 ? (
                      <div className="space-y-2">
                        {dailyPositions.map(posDetail => (
                          <div key={posDetail.id} className="space-y-1">
                            <Label htmlFor={`${emp.id}-${posDetail.name}-overtime`} className="text-xs font-normal">{posDetail.name} (jam)</Label>
                            <Input
                              id={`${emp.id}-${posDetail.name}-overtime`}
                              type="number"
                              placeholder="e.g. 10"
                              value={attendanceData[emp.id]?.overtimeByPosition?.[posDetail.name] ?? ''}
                              onChange={(e) => handlePerPositionInputChange(emp.id, posDetail.name, 'overtimeByPosition', e.target.value)}
                              className="h-8 w-24"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-xs text-center">-</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-center mt-2">{totalOvertime} jam</div>
                  </TableCell>
                   <TableCell>
                    <Input
                      type="number"
                      placeholder="e.g. 500000"
                      value={attendanceData[emp.id]?.bonus ?? ''}
                      onChange={(e) => handleInputChange(emp.id, 'bonus', e.target.value)}
                    />
                  </TableCell>
                   <TableCell>
                    <Input
                      type="number"
                      placeholder="e.g. 50000"
                      value={attendanceData[emp.id]?.potonganIdCard ?? ''}
                      onChange={(e) => handleInputChange(emp.id, 'potonganIdCard', e.target.value)}
                    />
                  </TableCell>
                   <TableCell>
                    <Input
                      type="number"
                      placeholder="e.g. 50000"
                      value={attendanceData[emp.id]?.potonganSimper ?? ''}
                      onChange={(e) => handleInputChange(emp.id, 'potonganSimper', e.target.value)}
                    />
                  </TableCell>
                   <TableCell>
                    <Input
                      type="number"
                      placeholder="e.g. 100000"
                      value={attendanceData[emp.id]?.potonganDenda ?? ''}
                      onChange={(e) => handleInputChange(emp.id, 'potonganDenda', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="e.g. 25000"
                      value={attendanceData[emp.id]?.potonganPph ?? ''}
                      onChange={(e) => handleInputChange(emp.id, 'potonganPph', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2">
                      {(attendanceData[emp.id]?.otherDeductions || []).map((deduction, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input
                            type="text"
                            placeholder="Keterangan"
                            value={deduction.description}
                            onChange={(e) => handleOtherDeductionChange(emp.id, index, 'description', e.target.value)}
                            className="h-8"
                          />
                          <Input
                            type="number"
                            placeholder="Nominal"
                            value={deduction.amount || ''}
                            onChange={(e) => handleOtherDeductionChange(emp.id, index, 'amount', e.target.valueAsNumber || 0)}
                            className="h-8 w-32"
                          />
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeOtherDeduction(emp.id, index)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                      <Button variant="outline" size="sm" className="w-full" onClick={() => addOtherDeduction(emp.id)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> {T.addDeduction}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )})
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center">
                  {T.noData}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        )}
        </div>
      </CardContent>
    </Card>
  );
}
