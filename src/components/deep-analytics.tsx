"use client";

import { useMemo } from "react";
import { Activity, Flame, Target, TrendingUp } from "lucide-react";

type Goal = { id: string; title: string; category: string; done: boolean; createdAt: string; completedAt?: string; archived?: boolean; milestones: { id: string; title: string; done: boolean; due?: string }[] };
type Habit = { id: string; name: string; frequency: "Daily" | "Weekly"; days: number[]; logs: string[]; createdAt: string };
type JournalEntry = { date: string };
type Review = { date: string };

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function streakFor(habit: Habit) {
  const logs = new Set(habit.logs);
  const cursor = new Date();
  let streak = 0;
  if (!logs.has(dateKey(cursor))) cursor.setDate(cursor.getDate()-1);
  for (let i=0;i<370;i++) {
    if (habit.frequency === "Weekly" && !habit.days.includes(cursor.getDay())) { cursor.setDate(cursor.getDate()-1); continue; }
    if (!logs.has(dateKey(cursor))) break;
    streak++;
    cursor.setDate(cursor.getDate()-1);
  }
  return streak;
}

export default function DeepAnalytics({ goals, habits, journal, reviews }: { goals: Goal[]; habits: Habit[]; journal: JournalEntry[]; reviews: Review[] }) {
  const activeGoals = goals.filter(goal => !goal.archived);
  const now = new Date();
  const weekly = useMemo(() => Array.from({length:8},(_,index)=>{
    const start = new Date(now.getFullYear(),now.getMonth(),now.getDate()-((7-index)*7+6));
    const end = new Date(start); end.setDate(end.getDate()+6);
    const count = habits.reduce((sum,habit)=>sum+habit.logs.filter(day=>day>=dateKey(start)&&day<=dateKey(end)).length,0)
      + journal.filter(entry=>entry.date.slice(0,10)>=dateKey(start)&&entry.date.slice(0,10)<=dateKey(end)).length
      + reviews.filter(entry=>entry.date.slice(0,10)>=dateKey(start)&&entry.date.slice(0,10)<=dateKey(end)).length;
    return { label:start.toLocaleDateString(undefined,{month:"short",day:"numeric"}), count };
  }),[habits,journal,reviews]);
  const monthly = useMemo(()=>Array.from({length:6},(_,index)=>{
    const date=new Date(now.getFullYear(),now.getMonth()-(5-index),1);
    const prefix=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    const completed=goals.filter(goal=>goal.completedAt?.startsWith(prefix)).length;
    const checkins=habits.reduce((sum,habit)=>sum+habit.logs.filter(day=>day.startsWith(prefix)).length,0);
    return {label:date.toLocaleDateString(undefined,{month:"short"}),completed,checkins};
  }),[goals,habits]);
  const categoryRows=useMemo(()=>{
    const names=Array.from(new Set(activeGoals.map(goal=>goal.category)));
    return names.map(name=>({name,total:activeGoals.filter(goal=>goal.category===name).length,done:activeGoals.filter(goal=>goal.category===name&&goal.done).length}))
      .sort((a,b)=>b.total-a.total);
  },[activeGoals]);
  const bestStreak=habits.reduce((best,habit)=>Math.max(best,streakFor(habit)),0);
  const totalLogs=habits.reduce((sum,habit)=>sum+habit.logs.length,0);
  const maxWeekly=Math.max(1,...weekly.map(item=>item.count));
  const maxMonthly=Math.max(1,...monthly.map(item=>item.checkins));
  return <section id="analytics" className="surface mt-5 rounded-2xl p-5 sm:p-6">
    <div><p className="text-xs text-muted">THE BIGGER PICTURE</p><h2 className="mt-1 text-lg font-semibold">Deeper analytics</h2><p className="mt-1 text-xs text-muted">Trends calculated from your saved workspace activity.</p></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Target} label="Active resolutions" value={String(activeGoals.length)} detail={`${activeGoals.filter(g=>g.done).length} completed`}/>
      <Metric icon={Activity} label="Habit check-ins" value={String(totalLogs)} detail="All recorded check-ins"/>
      <Metric icon={Flame} label="Best current streak" value={String(bestStreak)} detail="Scheduled days in a row"/>
      <Metric icon={TrendingUp} label="Journal & reviews" value={String(journal.length+reviews.length)} detail="Reflection records"/>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-white/[.07] p-4"><h3 className="text-sm font-medium">Weekly activity</h3><p className="mt-1 text-[10px] text-muted">Habit check-ins, journal entries and reviews · last 8 weeks</p><div className="mt-5 flex h-36 items-end gap-2">{weekly.map(item=><div key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-2"><span className="text-[9px] text-muted">{item.count}</span><div className="flex w-full flex-1 items-end rounded-t bg-white/[.04]"><div title={`${item.count} activities`} className="w-full rounded-t bg-[#c9a45e]" style={{height:`${Math.max(3,item.count/maxWeekly*100)}%`}}/></div><span className="text-[9px] text-muted">{item.label}</span></div>)}</div></div>
      <div className="rounded-xl border border-white/[.07] p-4"><h3 className="text-sm font-medium">Monthly momentum</h3><p className="mt-1 text-[10px] text-muted">Completed resolutions and habit check-ins · last 6 months</p><div className="mt-5 space-y-3">{monthly.map(item=><div key={item.label}><div className="mb-1 flex justify-between text-[10px]"><span className="text-muted">{item.label}</span><span>{item.completed} resolutions · {item.checkins} check-ins</span></div><div className="h-2 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-[#c9a45e]" style={{width:`${item.checkins/maxMonthly*100}%`}}/></div></div>)}</div></div>
    </div>
    <div className="mt-5 rounded-xl border border-white/[.07] p-4"><h3 className="text-sm font-medium">Resolution completion by category</h3><div className="mt-4 space-y-3">{categoryRows.length?categoryRows.map(row=><div key={row.name}><div className="mb-1 flex justify-between text-xs"><span>{row.name}</span><span className="text-muted">{row.done}/{row.total} completed</span></div><div className="h-2 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-emerald-400/80" style={{width:`${row.total?row.done/row.total*100:0}%`}}/></div></div>):<p className="text-xs text-muted">Add resolutions to see category progress.</p>}</div></div>
  </section>;
}

function Metric({icon:Icon,label,value,detail}:{icon:typeof Target;label:string;value:string;detail:string}) {
  return <div className="rounded-xl border border-white/[.07] p-4"><div className="flex items-center justify-between text-muted"><span className="text-[10px]">{label}</span><Icon size={15} className="text-gold"/></div><p className="mt-3 text-2xl font-semibold">{value}</p><p className="mt-1 text-[10px] text-muted">{detail}</p></div>;
}
