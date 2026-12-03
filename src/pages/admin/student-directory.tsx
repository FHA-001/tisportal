import { useState, useMemo } from 'react';
import { DashboardLayout } from '@/components/shared/dashboard-layout';
import { ProtectedRoute } from '@/components/shared/protected-route';
import { PageHeader } from '@/components/shared/page-header';
import { useStudents } from '@/hooks/use-users';
import { useClasses } from '@/hooks/use-academics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Loader2, Users } from 'lucide-react';

export default function AdminStudentDirectory() {
  const { data: students = [], isLoading: loadingStudents, error } = useStudents('admin');
  const { data: classes = [] } = useClasses();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredStudents = useMemo(() => {
    const lower = search.trim().toLowerCase();

    return students.filter((student: any) => {
      const lifecycle = student.enrollment_status || (student.is_active ? 'active' : 'inactive');
      
      const matchesSearch = !lower ||
        (student.full_name || '').toLowerCase().includes(lower) ||
        (student.admission_number || '').toLowerCase().includes(lower) ||
        (student.username || '').toLowerCase().includes(lower);

      const matchesClass = classFilter === 'all' || student.class_id === classFilter;
      const matchesGender = genderFilter === 'all' || student.gender === genderFilter;
      const matchesStatus = statusFilter === 'all' || lifecycle === statusFilter;

      return matchesSearch && matchesClass && matchesGender && matchesStatus;
    });
  }, [students, search, classFilter, genderFilter, statusFilter]);

  const clearFilters = () => {
    setSearch('');
    setClassFilter('all');
    setGenderFilter('all');
    setStatusFilter('all');
  };

  const hasActiveFilters = search || classFilter !== 'all' || genderFilter !== 'all' || statusFilter !== 'all';

  return (
    <ProtectedRoute requiredRole="admin">
      <DashboardLayout role="admin">
        <div className="space-y-6">
          <PageHeader
            title="Student Directory"
            description="View and search all student records"
          />

          {/* Filters */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, admission number, or username..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {classes.map((cls: any) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue placeholder="All Genders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genders</SelectItem>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="graduated">Graduated</SelectItem>
                  <SelectItem value="withdrawn">Withdrawn</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters} className="w-full sm:w-auto">
                Clear Filters
              </Button>
            )}
          </div>

          {/* Results count */}
          <div className="text-sm text-muted-foreground">
            {loadingStudents ? 'Loading...' : `${filteredStudents.length} student${filteredStudents.length !== 1 ? 's' : ''} found`}
          </div>

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-12">S/N</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Admission #</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingStudents ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading students...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-destructive">
                      Error loading students. Please try again.
                    </TableCell>
                  </TableRow>
                ) : filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground/50" />
                        <span>No students found matching your criteria.</span>
                        {hasActiveFilters && (
                          <Button variant="link" onClick={clearFilters} className="h-auto p-0">
                            Clear filters
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student: any, index: number) => {
                    const lifecycle = student.enrollment_status || (student.is_active ? 'active' : 'inactive');
                    return (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                        <TableCell className="font-medium">{student.full_name}</TableCell>
                        <TableCell className="text-muted-foreground">{student.username || '-'}</TableCell>
                        <TableCell className="font-medium text-navy-700 dark:text-navy-300">
                          {student.admission_number || '-'}
                        </TableCell>
                        <TableCell>{student.classes?.name || '-'}</TableCell>
                        <TableCell>{student.gender || '-'}</TableCell>
                        <TableCell>{student.phone_number || '-'}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                            lifecycle === 'active' 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : lifecycle === 'graduated'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : lifecycle === 'withdrawn'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                          }`}>
                            {lifecycle.charAt(0).toUpperCase() + lifecycle.slice(1)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

