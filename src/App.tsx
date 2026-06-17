import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login/Login";
import DashboardLayout from "./components/layout/DashboardLayout";

import StudentDashboard from "./pages/student/StudentDashboard";
import StudentAchievements from "./pages/student/StudentAchievements";
import StudentReport from "./pages/student/StudentReport";

import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherStudents from "./pages/teacher/TeacherStudents";
import TeacherEvaluations from "./pages/teacher/TeacherEvaluations";
import TeacherReview from "./pages/teacher/TeacherReview";

import ParentDashboard from "./pages/parent/ParentDashboard";
import ParentMessages from "./pages/parent/ParentMessages";

import AdminDashboard from "./pages/admin/AdminDashboard";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/student" element={<DashboardLayout allowedRole="student" />}>
          <Route index element={<StudentDashboard />} />
          <Route path="achievements" element={<StudentAchievements />} />
          <Route path="report" element={<StudentReport />} />
        </Route>

        <Route path="/teacher" element={<DashboardLayout allowedRole="teacher" />}>
          <Route index element={<TeacherDashboard />} />
          <Route path="students" element={<TeacherStudents />} />
          <Route path="evaluations" element={<TeacherEvaluations />} />
          <Route path="review" element={<TeacherReview />} />
        </Route>

        <Route path="/parent" element={<DashboardLayout allowedRole="parent" />}>
          <Route index element={<ParentDashboard />} />
          <Route path="messages" element={<ParentMessages />} />
        </Route>

        <Route path="/admin" element={<DashboardLayout allowedRole="admin" />}>
          <Route index element={<AdminDashboard />} />
        </Route>

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
