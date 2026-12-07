import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { isAdminRole } from "@/lib/roles";

function getISOMonday(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  const mondayOfWeek1 = new Date(jan4);
  mondayOfWeek1.setUTCDate(jan4.getUTCDate() - (dayOfWeek - 1));
  const monday = new Date(mondayOfWeek1);
  monday.setUTCDate(mondayOfWeek1.getUTCDate() + (week - 1) * 7);
  return monday;
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const yearParam = searchParams.get("year");
  const weekParam = searchParams.get("week");

  const where: any = {
    tenantId: session.user.tenantId,
    status: { not: "DRAFT" },
  };
  if (yearParam !== "all") where.year = parseInt(yearParam || "2026");
  if (weekParam && weekParam !== "all") where.weekNumber = parseInt(weekParam);

  try {
    const reports = await prisma.weekReport.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        tasks: true,
      },
    });

    let totalProjectsSet = new Set<string>();
    let totalTasks = 0;
    let totalDocs = 0;
    let totalSets = 0;

    const deptStatusStats = { DONE: 0, IN_PROGRESS: 0, STOPPED: 0 };
    const deptDocTypeStats: Record<string, number> = {};
    const deptProjectTaskStats: Record<string, number> = {};
    const deptActiveProjectCounts: Record<string, number> = {};
    const deptTaskToProjects: Record<string, Record<string, number>> = {};
    const deptProjectToTasks: Record<string, Record<string, number>> = {};
    const deptNonProjectTasksMap: Record<string, { name: string; note: string; count: number }> = {};

    const weeklyActivityMap: Record<string, { year: number; week: number; counts: Record<string, number>; userTypes: Record<string, Record<string, number>>; deptTypes: Record<string, number> }> = {};
    const employeeNamesMap: Record<string, string> = {};

    let utilAdmin = 0;
    let utilNonProject = 0;
    let utilProject = 0;

    const employeesMap: Record<string, any> = {};

    reports.forEach((report) => {
      const userKey = report.user.id;
      const userName = report.user.name || report.user.email;
      employeeNamesMap[userKey] = userName;

      if (!employeesMap[userKey]) {
        employeesMap[userKey] = {
          id: userKey,
          name: userName,
          allProjectsSet: new Set<string>(),
          activeProjectCounts: {} as Record<string, number>,
          tasks: {} as Record<string, number>,
          taskToProjects: {} as Record<string, Record<string, number>>,
          projectToTasks: {} as Record<string, Record<string, number>>,
          nonProjectTasksMap: {} as Record<string, { name: string; note: string; count: number }>,
          totalTasks: 0,
          totalDocs: 0,
          totalSets: 0,
          statusStats: { DONE: 0, IN_PROGRESS: 0, STOPPED: 0 },
          docTypeStats: {} as Record<string, number>,
          utilization: { admin: 0, nonProject: 0, project: 0 },
        };
      }

      const weekKey = `${report.year}-${report.weekNumber}`;
      if (!weeklyActivityMap[weekKey]) {
        weeklyActivityMap[weekKey] = { year: report.year, week: report.weekNumber, counts: {}, userTypes: {}, deptTypes: {} };
      }

      report.tasks.forEach((task) => {
        if (task.docType?.toLowerCase().includes("отпуск")) return;

        const taskName = task.docType?.trim() || "Без названия";
        const projectName = task.projectLabel?.trim() || "Без проекта";
        const projectLower = projectName.toLowerCase();
        const isNonProject = projectLower === "внепроектная задача";
        const isAdminActivity = projectLower.includes("административная");
        const isDoneOrInProgress = task.status === "DONE" || task.status === "IN_PROGRESS";

        if (task.status) {
          deptStatusStats[task.status] = (deptStatusStats[task.status] || 0) + 1;
          employeesMap[userKey].statusStats[task.status] =
            (employeesMap[userKey].statusStats[task.status] || 0) + 1;
        }

        if (isDoneOrInProgress) {
          totalTasks++;
          employeesMap[userKey].totalTasks++;

          if (task.quantity > 0 || task.quantityLabel === "комплект") {
            totalDocs += task.quantity;
            employeesMap[userKey].totalDocs += task.quantity;
          }
          if (task.quantityLabel === "комплект") {
            totalSets++;
            employeesMap[userKey].totalSets++;
          }

          deptDocTypeStats[taskName] = (deptDocTypeStats[taskName] || 0) + 1;
          employeesMap[userKey].docTypeStats[taskName] =
            (employeesMap[userKey].docTypeStats[taskName] || 0) + 1;

          if (!isNonProject) {
            // Административная деятельность учитывается как проект.
            // Проект попадает в список только если у него есть DONE/IN_PROGRESS задача.
            totalProjectsSet.add(projectName);
            employeesMap[userKey].allProjectsSet.add(projectName);

            deptProjectTaskStats[taskName] = (deptProjectTaskStats[taskName] || 0) + 1;
            employeesMap[userKey].tasks[taskName] =
              (employeesMap[userKey].tasks[taskName] || 0) + 1;

            employeesMap[userKey].activeProjectCounts[projectName] =
              (employeesMap[userKey].activeProjectCounts[projectName] || 0) + 1;
            deptActiveProjectCounts[projectName] =
              (deptActiveProjectCounts[projectName] || 0) + 1;

            if (!employeesMap[userKey].taskToProjects[taskName]) {
              employeesMap[userKey].taskToProjects[taskName] = {};
            }
            employeesMap[userKey].taskToProjects[taskName][projectName] =
              (employeesMap[userKey].taskToProjects[taskName][projectName] || 0) + 1;

            if (!employeesMap[userKey].projectToTasks[projectName]) {
              employeesMap[userKey].projectToTasks[projectName] = {};
            }
            employeesMap[userKey].projectToTasks[projectName][taskName] =
              (employeesMap[userKey].projectToTasks[projectName][taskName] || 0) + 1;

            if (!deptTaskToProjects[taskName]) deptTaskToProjects[taskName] = {};
            deptTaskToProjects[taskName][projectName] =
              (deptTaskToProjects[taskName][projectName] || 0) + 1;

            if (!deptProjectToTasks[projectName]) deptProjectToTasks[projectName] = {};
            deptProjectToTasks[projectName][taskName] =
              (deptProjectToTasks[projectName][taskName] || 0) + 1;
          } else {
            const note = task.note?.trim() || "";
            const npKey = `${taskName}|||${note}`;

            if (!employeesMap[userKey].nonProjectTasksMap[npKey]) {
              employeesMap[userKey].nonProjectTasksMap[npKey] = { name: taskName, note, count: 0 };
            }
            employeesMap[userKey].nonProjectTasksMap[npKey].count++;

            if (!deptNonProjectTasksMap[npKey]) {
              deptNonProjectTasksMap[npKey] = { name: taskName, note, count: 0 };
            }
            deptNonProjectTasksMap[npKey].count++;
          }

          weeklyActivityMap[weekKey].counts[userKey] = (weeklyActivityMap[weekKey].counts[userKey] || 0) + 1;
          if (!weeklyActivityMap[weekKey].userTypes[userKey]) weeklyActivityMap[weekKey].userTypes[userKey] = {};
          weeklyActivityMap[weekKey].userTypes[userKey][taskName] = (weeklyActivityMap[weekKey].userTypes[userKey][taskName] || 0) + 1;
          weeklyActivityMap[weekKey].deptTypes[taskName] = (weeklyActivityMap[weekKey].deptTypes[taskName] || 0) + 1;

          if (isAdminActivity) {
            utilAdmin++;
            employeesMap[userKey].utilization.admin++;
          } else if (isNonProject) {
            utilNonProject++;
            employeesMap[userKey].utilization.nonProject++;
          } else {
            utilProject++;
            employeesMap[userKey].utilization.project++;
          }
        }
      });
    });

    const employees = Object.values(employeesMap).map((emp: any) => {
      const topProjects = Object.entries(emp.activeProjectCounts)
        .map(([name, count]) => ({ name, count: count as number }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      const topTasks = Object.entries(emp.tasks)
        .map(([name, count]) => ({ name, count: count as number }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      const allTasks = Object.entries(emp.tasks)
        .map(([name, count]) => ({
          name,
          count: count as number,
          projects: Object.entries(emp.taskToProjects[name] || {})
            .map(([pName, pCount]) => ({ name: pName, count: pCount as number }))
            .sort((a, b) => b.count - a.count),
        }))
        .sort((a, b) => b.count - a.count);

      const allProjects = Array.from(emp.allProjectsSet as Set<string>)
        .map((name) => ({
          name,
          tasks: Object.entries(emp.projectToTasks[name] || {})
            .map(([tName, tCount]) => ({ name: tName, count: tCount as number }))
            .sort((a, b) => b.count - a.count),
        }))
        .sort((a, b) => {
          const aSum = a.tasks.reduce((s, t) => s + t.count, 0);
          const bSum = b.tasks.reduce((s, t) => s + t.count, 0);
          if (aSum !== bSum) return bSum - aSum;
          return a.name.localeCompare(b.name);
        });

      const nonProjectTasks = Object.values(emp.nonProjectTasksMap)
        .sort((a: any, b: any) => b.count - a.count) as { name: string; note: string; count: number }[];

      const projectStats = Object.entries(emp.activeProjectCounts)
        .map(([name, value]) => ({ name, value: value as number }))
        .sort((a, b) => b.value - a.value);

      const utilization = [
        { name: "Проекты", value: emp.utilization.project },
        { name: "Административная деятельность", value: emp.utilization.admin },
        { name: "Внепроектные задачи", value: emp.utilization.nonProject },
      ].filter(d => d.value > 0);

      return {
        id: emp.id,
        name: emp.name,
        totalProjects: (emp.allProjectsSet as Set<string>).size,
        totalTasks: emp.totalTasks,
        totalDocs: emp.totalDocs,
        totalSets: emp.totalSets,
        totalNonProjectTasks: nonProjectTasks.reduce((s, t) => s + t.count, 0),
        topProjects,
        topTasks,
        allProjects,
        allTasks,
        nonProjectTasks,
        statusStats: emp.statusStats,
        docTypeStats: Object.entries(emp.docTypeStats).map(([name, value]) => ({ name, value: value as number })),
        projectStats,
        utilization,
      };
    }).sort((a, b) => b.totalTasks - a.totalTasks);

    const departmentTasks = Object.entries(deptProjectTaskStats)
      .map(([name, count]) => ({
        name,
        count,
        projects: Object.entries(deptTaskToProjects[name] || {})
          .map(([pName, pCount]) => ({ name: pName, count: pCount as number }))
          .sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => b.count - a.count);

    const departmentProjects = Array.from(totalProjectsSet)
      .map((name) => ({
        name,
        tasks: Object.entries(deptProjectToTasks[name] || {})
          .map(([tName, tCount]) => ({ name: tName, count: tCount as number }))
          .sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => {
        const aSum = a.tasks.reduce((s, t) => s + t.count, 0);
        const bSum = b.tasks.reduce((s, t) => s + t.count, 0);
        if (aSum !== bSum) return bSum - aSum;
        return a.name.localeCompare(b.name);
      });

    const departmentNonProjectTasks = Object.values(deptNonProjectTasksMap)
      .sort((a, b) => b.count - a.count);

    const departmentStatusChart = [
      { name: "Сделано", value: deptStatusStats.DONE },
      { name: "В работе", value: deptStatusStats.IN_PROGRESS },
      { name: "Стоп", value: deptStatusStats.STOPPED },
    ].filter(d => d.value > 0);

    const departmentDocTypeChart = Object.entries(deptDocTypeStats)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    const departmentProjectChart = Object.entries(deptActiveProjectCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    const sortedWeekKeys = Object.keys(weeklyActivityMap).sort((a, b) => {
      const [ya, wa] = a.split("-").map(Number);
      const [yb, wb] = b.split("-").map(Number);
      if (ya !== yb) return ya - yb;
      return wa - wb;
    });

    const weeklyActivity = {
      weeks: sortedWeekKeys.map(key => {
        const w = weeklyActivityMap[key];
        const monday = getISOMonday(w.year, w.week);
        const dd = String(monday.getUTCDate()).padStart(2, "0");
        const mm = String(monday.getUTCMonth() + 1).padStart(2, "0");
        return {
          key,
          label: `${dd}.${mm}`,
          year: w.year,
          week: w.week,
          ...w.counts,
          _userTypes: w.userTypes,
          _deptTypes: w.deptTypes,
        };
      }),
      employees: Object.keys(employeeNamesMap).map(id => ({ id, name: employeeNamesMap[id] })),
    };

    const utilization = [
      { name: "Проекты", value: utilProject },
      { name: "Административная деятельность", value: utilAdmin },
      { name: "Внепроектные задачи", value: utilNonProject },
    ].filter(d => d.value > 0);

    return NextResponse.json({
      summary: { totalProjects: totalProjectsSet.size, totalTasks, totalDocs, totalSets },
      employees,
      departmentProjects,
      departmentTasks,
      departmentNonProjectTasks,
      departmentCharts: {
        status: departmentStatusChart,
        docTypes: departmentDocTypeChart,
        projects: departmentProjectChart,
      },
      weeklyActivity,
      utilization,
      utilizationAdmin: employees
        .map((e) => {
          const val = e.allProjects
            .filter((p) => p.name.toLowerCase().includes("адм") || p.name.toLowerCase().includes("внутрен"))
            .reduce((sum, p) => sum + p.tasks.reduce((ts, t) => ts + t.count, 0), 0);
          return { name: e.name, value: val };
        })
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value),
      utilizationProject: employees
        .map((e) => {
          const val = e.allProjects
            .filter((p) => {
              const n = p.name.toLowerCase().trim();
              return n !== "" && n !== "—" && n !== "-" && !n.includes("внепроект") && !n.includes("адм") && !n.includes("внутрен");
            })
            .reduce((sum, p) => sum + p.tasks.reduce((ts, t) => ts + t.count, 0), 0);
          return { name: e.name, value: val };
        })
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value),
      utilizationWithoutAdmin: employees.filter((e) => { if (e.totalTasks <= 0) return false; const nonAdminTasks = e.allTasks.filter((t) => !(t.projects.length > 0 && t.projects.every((p) => p.name.toLowerCase().includes("административн")))); const hasNonAdminProject = e.allProjects.some((p) => !p.name.toLowerCase().includes("административн")); return hasNonAdminProject || nonAdminTasks.length > 0; }).map((e) => ({ name: e.name, value: e.totalTasks })),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}