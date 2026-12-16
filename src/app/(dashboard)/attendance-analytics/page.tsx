'use client'

/**
 * HIDDEN ANALYTICS PAGE - Lab Attendance Tracking
 * 
 * This page is NOT exposed in the navigation. It provides analytics 
 * and reporting for lab member attendance data for future admin use.
 * 
 * Access via: /attendance-analytics
 * 
 * To expose this page in the future, add it to the sidebar navigation
 * in src/components/layout/responsive-sidebar.tsx
 */

import { useState, useMemo } from 'react'
import { useQuery } from '@apollo/client/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChartSkeleton } from '@/components/skeletons'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Bar, BarChart, Pie, PieChart, Cell, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, Area, AreaChart, Line, LineChart } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Building2, Home, DoorOpen, Calendar as CalendarIcon, Clock, Users, TrendingUp, Download } from 'lucide-react'
import { format, subDays, eachDayOfInterval, isWeekend, parseISO } from 'date-fns'
import {
  GetTeamPresenceDocument,
  GetTeamPresenceQuery,
  GetPresenceCountsDocument,
  GetPresenceCountsQuery,
  GetAttendanceLogsDocument,
  GetAttendanceLogsQuery,
} from '@/generated/graphql/graphql'

// Status colors matching mobile app
const STATUS_COLORS = {
  IN_LAB: '#86D66F',
  WORKING_FROM_HOME: '#DEAD71',
  OUT: '#D65C5C',
}

export default function AttendanceAnalyticsPage() {
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: subDays(new Date(), 30),
    to: new Date(),
  })

  // Fetch team presence data
  const { data: teamData, loading: teamLoading, error: teamError } = useQuery<GetTeamPresenceQuery>(
    GetTeamPresenceDocument
  )

  // Fetch presence counts
  const { data: countsData, loading: countsLoading } = useQuery<GetPresenceCountsQuery>(
    GetPresenceCountsDocument
  )

  // Fetch attendance logs for the date range
  const { data: logsData, loading: logsLoading } = useQuery<GetAttendanceLogsQuery>(
    GetAttendanceLogsDocument,
    {
      variables: {
        startDate: dateRange.from.toISOString(),
        endDate: dateRange.to.toISOString(),
        limit: 5000,
        offset: 0,
      },
    }
  )

  const loading = teamLoading || countsLoading || logsLoading
  const error = teamError

  // Calculate analytics from data
  const analytics = useMemo(() => {
    if (!teamData?.Members || !countsData || !logsData?.AttendanceLog) return null

    const members = teamData.Members
    const logs = logsData.AttendanceLog

    // Current status distribution from counts query
    const statusDistribution = {
      IN_LAB: countsData.inLab?.aggregate?.count || 0,
      WORKING_FROM_HOME: countsData.workingFromHome?.aggregate?.count || 0,
      OUT: countsData.out?.aggregate?.count || 0,
    }

    // Daily attendance over time from logs
    const days = eachDayOfInterval({ start: dateRange.from, end: dateRange.to })
      .filter(d => !isWeekend(d))
    
    const dailyAttendance = days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const dayLogs = logs.filter(l => {
        const logDate = format(parseISO(l.startTime), 'yyyy-MM-dd')
        return logDate === dayStr
      })
      
      return {
        date: format(day, 'MMM d'),
        fullDate: dayStr,
        inLab: dayLogs.filter(l => l.status === 'IN_LAB').length,
        wfh: dayLogs.filter(l => l.status === 'WORKING_FROM_HOME').length,
        total: dayLogs.length,
      }
    })

    // Calculate member statistics from logs
    const memberStats = members.map(m => {
      const memberLogs = logs.filter(l => l.memberId === m.id)
      const inLabCount = memberLogs.filter(l => l.status === 'IN_LAB').length
      const wfhCount = memberLogs.filter(l => l.status === 'WORKING_FROM_HOME').length
      
      // Calculate total hours (if endTime is available)
      const totalHours = memberLogs.reduce((sum, l) => {
        if (l.startTime && l.endTime) {
          const start = new Date(l.startTime)
          const end = new Date(l.endTime)
          return sum + (end.getTime() - start.getTime()) / (1000 * 60 * 60)
        }
        return sum
      }, 0)
      
      const avgHours = memberLogs.length > 0 ? totalHours / memberLogs.length : 0
      
      return {
        id: m.id,
        name: m.name,
        role: m.role,
        totalDays: memberLogs.length,
        avgHours: Math.round(avgHours * 10) / 10,
        totalHours: Math.round(totalHours),
        inLabDays: inLabCount,
        wfhDays: wfhCount,
        inLabPercentage: memberLogs.length > 0 ? Math.round((inLabCount / memberLogs.length) * 100) : 0,
      }
    }).sort((a, b) => b.totalHours - a.totalHours)

    // Day of week pattern
    const dayOfWeekPattern = [1, 2, 3, 4, 5].map(dayNum => {
      const dayName = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][dayNum]
      const dayLogs = logs.filter(l => parseISO(l.startTime).getDay() === dayNum)
      
      return {
        day: dayName,
        inLab: dayLogs.filter(l => l.status === 'IN_LAB').length,
        wfh: dayLogs.filter(l => l.status === 'WORKING_FROM_HOME').length,
      }
    })

    // Member overlap calculation
    const overlaps: Array<{ member1: string; member2: string; overlapCount: number }> = []
    const memberPairs = new Map<string, number>()
    
    days.forEach(day => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const dayLogs = logs.filter(l => 
        format(parseISO(l.startTime), 'yyyy-MM-dd') === dayStr && 
        l.status === 'IN_LAB'
      )
      
      for (let i = 0; i < dayLogs.length; i++) {
        for (let j = i + 1; j < dayLogs.length; j++) {
          const pairKey = [dayLogs[i].memberId, dayLogs[j].memberId].sort().join('-')
          memberPairs.set(pairKey, (memberPairs.get(pairKey) || 0) + 1)
        }
      }
    })

    memberPairs.forEach((count, pairKey) => {
      const [m1, m2] = pairKey.split('-')
      const member1 = members.find(m => m.id === m1)?.name || m1
      const member2 = members.find(m => m.id === m2)?.name || m2
      overlaps.push({ member1, member2, overlapCount: count })
    })
    overlaps.sort((a, b) => b.overlapCount - a.overlapCount)

    // Summary stats
    const totalWorkDays = days.length
    const avgDailyAttendance = dailyAttendance.reduce((sum, d) => sum + d.total, 0) / totalWorkDays || 0
    const totalAttendance = dailyAttendance.reduce((sum, d) => sum + d.total, 0)
    const totalInLab = dailyAttendance.reduce((sum, d) => sum + d.inLab, 0)
    const avgInLabPercentage = totalAttendance > 0 ? (totalInLab / totalAttendance) * 100 : 0

    return {
      statusDistribution,
      dailyAttendance,
      memberStats,
      dayOfWeekPattern,
      overlaps: overlaps.slice(0, 10),
      summary: {
        totalMembers: members.length,
        totalWorkDays,
        avgDailyAttendance: Math.round(avgDailyAttendance * 10) / 10,
        avgInLabPercentage: Math.round(avgInLabPercentage),
      },
    }
  }, [teamData, countsData, logsData, dateRange])

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Attendance Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Lab presence tracking and insights (Admin Only)
            </p>
          </div>
          <div className="space-y-6">
            <ChartSkeleton height="h-80" />
            <div className="grid gap-8 grid-cols-1 lg:grid-cols-2">
              <ChartSkeleton height="h-64" />
              <ChartSkeleton height="h-64" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-destructive">Error loading attendance data: {error.message}</div>
        </div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Attendance Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Lab presence tracking and insights (Admin Only)
            </p>
          </div>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No attendance data available yet.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Run the seed script to populate sample data: <code className="bg-muted px-2 py-1 rounded">npm run db:seed -- --reset</code>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg--app-background-gradient">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight">Attendance Analytics</h1>
              <Badge variant="secondary" className="ml-2">Hidden</Badge>
            </div>
            <p className="text-muted-foreground mt-2">
              Lab presence tracking and insights (Admin Only)
            </p>
          </div>
          
          {/* Date Range Selector */}
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[280px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(dateRange.from, 'LLL dd, y')} - {format(dateRange.to, 'LLL dd, y')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    if (range?.from && range?.to) {
                      setDateRange({ from: range.from, to: range.to })
                    }
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="icon" title="Export Data">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.summary.totalMembers}</div>
              <p className="text-xs text-muted-foreground">Active lab members</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Daily Attendance</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.summary.avgDailyAttendance}</div>
              <p className="text-xs text-muted-foreground">members per day</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In-Lab Rate</CardTitle>
              <Building2 className="h-4 w-4" style={{ color: STATUS_COLORS.IN_LAB }} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.summary.avgInLabPercentage}%</div>
              <p className="text-xs text-muted-foreground">of work days</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Period</CardTitle>
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.summary.totalWorkDays}</div>
              <p className="text-xs text-muted-foreground">work days analyzed</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="members">By Member</TabsTrigger>
            <TabsTrigger value="patterns">Patterns</TabsTrigger>
            <TabsTrigger value="collaboration">Collaboration</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Current Status Distribution</CardTitle>
                  <CardDescription>Real-time lab presence status</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      inLab: { label: 'In Lab', color: STATUS_COLORS.IN_LAB },
                      wfh: { label: 'WFH', color: STATUS_COLORS.WORKING_FROM_HOME },
                      out: { label: 'Out', color: STATUS_COLORS.OUT },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'In Lab', value: analytics.statusDistribution.IN_LAB || 0, color: STATUS_COLORS.IN_LAB },
                            { name: 'Working from Home', value: analytics.statusDistribution.WORKING_FROM_HOME || 0, color: STATUS_COLORS.WORKING_FROM_HOME },
                            { name: 'Out', value: analytics.statusDistribution.OUT || 0, color: STATUS_COLORS.OUT },
                          ]}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={(entry) => entry.value > 0 ? `${entry.name}: ${entry.value}` : ''}
                          outerRadius={100}
                          dataKey="value"
                        >
                          {[STATUS_COLORS.IN_LAB, STATUS_COLORS.WORKING_FROM_HOME, STATUS_COLORS.OUT].map((color, index) => (
                            <Cell key={`cell-${index}`} fill={color} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Day of Week Pattern</CardTitle>
                  <CardDescription>Typical attendance by day</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      inLab: { label: 'In Lab', color: STATUS_COLORS.IN_LAB },
                      wfh: { label: 'WFH', color: STATUS_COLORS.WORKING_FROM_HOME },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.dayOfWeekPattern}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Bar dataKey="inLab" name="In Lab" fill={STATUS_COLORS.IN_LAB} stackId="a" />
                        <Bar dataKey="wfh" name="WFH" fill={STATUS_COLORS.WORKING_FROM_HOME} stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>

            {/* Daily Attendance Over Time */}
            <Card>
              <CardHeader>
                <CardTitle>Daily Attendance Trend</CardTitle>
                <CardDescription>Lab and remote presence over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    inLab: { label: 'In Lab', color: STATUS_COLORS.IN_LAB },
                    wfh: { label: 'WFH', color: STATUS_COLORS.WORKING_FROM_HOME },
                  }}
                  className="h-[400px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.dailyAttendance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                      />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="inLab"
                        name="In Lab"
                        stackId="1"
                        fill={STATUS_COLORS.IN_LAB}
                        stroke={STATUS_COLORS.IN_LAB}
                        fillOpacity={0.6}
                      />
                      <Area
                        type="monotone"
                        dataKey="wfh"
                        name="WFH"
                        stackId="1"
                        fill={STATUS_COLORS.WORKING_FROM_HOME}
                        stroke={STATUS_COLORS.WORKING_FROM_HOME}
                        fillOpacity={0.6}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Member Attendance Summary</CardTitle>
                <CardDescription>Individual attendance metrics for the selected period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-2 font-medium">Member</th>
                        <th className="text-left py-3 px-2 font-medium">Role</th>
                        <th className="text-center py-3 px-2 font-medium">Days</th>
                        <th className="text-center py-3 px-2 font-medium">In Lab</th>
                        <th className="text-center py-3 px-2 font-medium">WFH</th>
                        <th className="text-center py-3 px-2 font-medium">In-Lab %</th>
                        <th className="text-center py-3 px-2 font-medium">Avg Hours</th>
                        <th className="text-center py-3 px-2 font-medium">Total Hours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.memberStats.map((member) => (
                        <tr key={member.id} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-2 font-medium">{member.name}</td>
                          <td className="py-3 px-2">
                            <Badge variant="outline">{member.role || 'N/A'}</Badge>
                          </td>
                          <td className="py-3 px-2 text-center">{member.totalDays}</td>
                          <td className="py-3 px-2 text-center">
                            <span style={{ color: STATUS_COLORS.IN_LAB }}>{member.inLabDays}</span>
                          </td>
                          <td className="py-3 px-2 text-center">
                            <span style={{ color: STATUS_COLORS.WORKING_FROM_HOME }}>{member.wfhDays}</span>
                          </td>
                          <td className="py-3 px-2 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div 
                                className="h-2 rounded-full bg-muted overflow-hidden"
                                style={{ width: '60px' }}
                              >
                                <div 
                                  className="h-full rounded-full"
                                  style={{ 
                                    width: `${member.inLabPercentage}%`,
                                    backgroundColor: STATUS_COLORS.IN_LAB 
                                  }}
                                />
                              </div>
                              <span className="text-sm">{member.inLabPercentage}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-center">{member.avgHours}h</td>
                          <td className="py-3 px-2 text-center font-medium">{member.totalHours}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Hours by Member</CardTitle>
                <CardDescription>Total working hours comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    totalHours: { label: 'Total Hours', color: 'hsl(var(--primary))' },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.memberStats} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={120} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="totalHours" name="Total Hours" fill="hsl(var(--primary))" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Patterns Tab */}
          <TabsContent value="patterns" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>In-Lab vs WFH Ratio by Member</CardTitle>
                  <CardDescription>Preference for lab vs remote work</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      inLabDays: { label: 'In Lab Days', color: STATUS_COLORS.IN_LAB },
                      wfhDays: { label: 'WFH Days', color: STATUS_COLORS.WORKING_FROM_HOME },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.memberStats} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={120} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Bar dataKey="inLabDays" name="In Lab" fill={STATUS_COLORS.IN_LAB} stackId="a" />
                        <Bar dataKey="wfhDays" name="WFH" fill={STATUS_COLORS.WORKING_FROM_HOME} stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Attendance by Day of Week</CardTitle>
                  <CardDescription>When do members work the most?</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      inLab: { label: 'In Lab', color: STATUS_COLORS.IN_LAB },
                      wfh: { label: 'WFH', color: STATUS_COLORS.WORKING_FROM_HOME },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.dayOfWeekPattern}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="inLab" 
                          name="In Lab" 
                          stroke={STATUS_COLORS.IN_LAB} 
                          strokeWidth={2}
                          dot={{ fill: STATUS_COLORS.IN_LAB }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="wfh" 
                          name="WFH" 
                          stroke={STATUS_COLORS.WORKING_FROM_HOME}
                          strokeWidth={2}
                          dot={{ fill: STATUS_COLORS.WORKING_FROM_HOME }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Collaboration Tab */}
          <TabsContent value="collaboration" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Member Overlap Analysis</CardTitle>
                <CardDescription>
                  Which team members are in the lab together most often?
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics.overlaps.length > 0 ? (
                  <div className="space-y-4">
                    {analytics.overlaps.map((overlap, index) => (
                      <div 
                        key={`${overlap.member1}-${overlap.member2}`}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{overlap.member1}</p>
                            <p className="text-sm text-muted-foreground">with</p>
                            <p className="font-medium">{overlap.member2}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold" style={{ color: STATUS_COLORS.IN_LAB }}>
                            {overlap.overlapCount}
                          </p>
                          <p className="text-sm text-muted-foreground">days together</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-muted-foreground">
                    No overlap data available for the selected period
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Collaboration Insights</CardTitle>
                <CardDescription>Key takeaways from attendance patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="h-5 w-5" style={{ color: STATUS_COLORS.IN_LAB }} />
                      <h4 className="font-semibold">Most In-Lab</h4>
                    </div>
                    <p className="text-2xl font-bold">
                      {analytics.memberStats[0]?.name || 'N/A'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {analytics.memberStats[0]?.inLabDays || 0} days in lab
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Home className="h-5 w-5" style={{ color: STATUS_COLORS.WORKING_FROM_HOME }} />
                      <h4 className="font-semibold">Most Remote</h4>
                    </div>
                    <p className="text-2xl font-bold">
                      {[...analytics.memberStats].sort((a, b) => b.wfhDays - a.wfhDays)[0]?.name || 'N/A'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {[...analytics.memberStats].sort((a, b) => b.wfhDays - a.wfhDays)[0]?.wfhDays || 0} WFH days
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-primary" />
                      <h4 className="font-semibold">Longest Hours</h4>
                    </div>
                    <p className="text-2xl font-bold">
                      {analytics.memberStats[0]?.name || 'N/A'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {analytics.memberStats[0]?.totalHours || 0} total hours
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-5 w-5 text-primary" />
                      <h4 className="font-semibold">Best Lab Buddies</h4>
                    </div>
                    <p className="text-2xl font-bold">
                      {analytics.overlaps[0] 
                        ? `${analytics.overlaps[0].member1.split(' ')[0]} & ${analytics.overlaps[0].member2.split(' ')[0]}`
                        : 'N/A'
                      }
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {analytics.overlaps[0]?.overlapCount || 0} days together
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
