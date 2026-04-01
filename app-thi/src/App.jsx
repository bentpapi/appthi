import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, Users, CheckCircle, Plus, Trash2, LogOut, User, 
  Lock, Settings, FileText, Award, ChevronRight, PlayCircle, 
  Edit3, Eye, Clock, Save, Upload, X, Zap, AlertCircle, Calendar, GraduationCap,
  Key, UserCheck, ArrowLeftCircle, FileUp, Sparkles, Loader2, Bot, Download, ChevronLeft,
  Database, RefreshCw
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, updateDoc } from 'firebase/firestore';

// --- FIREBASE INITIALIZATION ---
const firebaseConfig = {
  apiKey: "AIzaSyDv7MCaKehPcOwrOD3ZWsR_d6RjMFLHGC8",
  authDomain: "app-thi-88d9b.firebaseapp.com",
  projectId: "app-thi-88d9b",
  storageBucket: "app-thi-88d9b.firebasestorage.app",
  messagingSenderId: "832013134460",
  appId: "1:832013134460:web:d3f14eee28f6a5bc8af7f9",
  measurementId: "G-VCJ5JC5LWV"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
// --- INITIAL DEMO DATA (AUTO-RECOVERY) ---
const INITIAL_EXAMS = [
  {
    id: 'exam_demo_1',
    title: 'Bài kiểm tra Kiến thức Tổng hợp (Bản Demo)',
    description: 'Đề thi mẫu được hệ thống tự động khôi phục để đảm bảo không bao giờ mất dữ liệu ban đầu.',
    duration: 30,
    targetGrades: ['3', '4', '5'],
    questions: [
      { id: 'q1', type: 'mcq', text: 'Thủ đô của Việt Nam là gì?', options: ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng'], correctAnswer: 1, points: 2 },
      { id: 'q2', type: 'tf', text: 'Trái đất quay quanh mặt trời, đúng hay sai?', correctAnswer: 'true', points: 2 },
      { id: 'q3', type: 'fill_blank', text: 'Chủ tịch Hồ Chí Minh sinh năm [1890] và mất năm [1969].', points: 2 },
      { id: 'q4', type: 'matching', text: 'Nối các quốc gia với thủ đô tương ứng:', pairs: [{ left: 'Pháp', right: 'Paris' }, { left: 'Nhật Bản', right: 'Tokyo' }, { left: 'Hàn Quốc', right: 'Seoul' }], points: 3 },
      { id: 'q5', type: 'essay', text: 'Hãy viết một đoạn văn ngắn trình bày suy nghĩ của bạn về môn Lịch sử.', points: 3 }
    ]
  }
];

// --- MAIN APPLICATION COMPONENT ---
export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [exams, setExams] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('login'); 
  const [activeExam, setActiveExam] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [originalAdmin, setOriginalAdmin] = useState(null);
  const [showChangePassword, setShowChangePassword] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    
    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const examsRef = collection(db, 'artifacts', appId, 'public', 'data', 'exams');
    const subsRef = collection(db, 'artifacts', appId, 'public', 'data', 'submissions');

    const unsubUsers = onSnapshot(usersRef, (snap) => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))), console.error);
    
    const unsubExams = onSnapshot(examsRef, (snap) => {
      if (snap.empty) {
        INITIAL_EXAMS.forEach(async (ex) => {
          try {
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'exams', ex.id), ex);
          } catch (err) { console.error("Lỗi khôi phục data:", err); }
        });
      } else {
        setExams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    }, console.error);

    const unsubSubs = onSnapshot(subsRef, (snap) => setSubmissions(snap.docs.map(d => ({ id: d.id, ...d.data() }))), console.error);

    return () => { unsubUsers(); unsubExams(); unsubSubs(); };
  }, [firebaseUser]);

  const handleLogin = (username, password) => {
    if (username === 'admin' && password === 'admin123') {
      const adminUser = { id: 'admin1', username: 'admin', role: 'admin', name: 'Quản trị viên' };
      setCurrentUser(adminUser);
      setCurrentView('admin_dashboard');
      return true;
    }
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      setCurrentUser(user);
      setCurrentView('student_dashboard');
      return true;
    }
    return false;
  };

  const handleRegister = async (username, password, name, classId, gender, dob) => {
    if (users.some(u => u.username === username) || username === 'admin') return false;
    const newId = `student_${Date.now()}`;
    const newUser = { id: newId, username, password, name, classId, gender, dob, role: 'student', createdAt: new Date().toISOString() };
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', newId), newUser);
      setCurrentUser(newUser);
      setCurrentView('student_dashboard');
      return true;
    } catch (error) {
      return false;
    }
  };

  const handleBulkRegister = async (studentsList) => {
    let successCount = 0, errorCount = 0, errors = [];
    const currentUsers = [...users];

    for (const student of studentsList) {
      const { username, password, name, classId, gender, dob } = student;
      if (currentUsers.some(u => u.username === username) || username === 'admin') {
        errorCount++;
        errors.push(`Tài khoản "${username}" đã tồn tại.`);
        continue;
      }
      const newId = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const newUser = { id: newId, username, password, name, classId, gender, dob, role: 'student', createdAt: new Date().toISOString() };
      try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', newId), newUser);
        currentUsers.push(newUser);
        successCount++;
      } catch (error) {
        errorCount++;
        errors.push(`Lỗi kết nối khi tạo "${username}".`);
      }
    }
    return { successCount, errorCount, errors };
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    setActiveExam(null);
  };

  const saveExam = async (newExam) => {
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'exams', newExam.id), newExam);
    } catch (error) { console.error(error); }
  };

  const deleteExam = async (examId) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'exams', examId));
    } catch (error) { console.error(error); }
  };

  const submitExam = async (examId, answers) => {
    const exam = exams.find(e => e.id === examId);
    let autoScore = 0, hasEssay = false;

    exam.questions.forEach(q => {
      const studentAnswer = answers[q.id];
      if (!studentAnswer && q.type !== 'fill_blank') return;

      if (q.type === 'mcq' && parseInt(studentAnswer) === q.correctAnswer) autoScore += q.points;
      else if (q.type === 'tf' && studentAnswer === q.correctAnswer) autoScore += q.points;
      else if (q.type === 'fill_blank') {
        const correctBlanks = [...q.text.matchAll(/\[(.*?)\]/g)].map(m => m[1].trim().toLowerCase());
        let correctCount = 0;
        const studentAnsObj = studentAnswer || {};
        correctBlanks.forEach((correct, i) => {
          if ((studentAnsObj[i] || '').trim().toLowerCase() === correct) correctCount++;
        });
        if (correctBlanks.length > 0) autoScore += (correctCount * (q.points / correctBlanks.length));
      } else if (q.type === 'matching') {
        let correctMatches = 0;
        q.pairs.forEach(pair => { if (studentAnswer && studentAnswer[pair.left] === pair.right) correctMatches++; });
        if (correctMatches === q.pairs.length) autoScore += q.points;
      } else if (q.type === 'essay') {
        hasEssay = true;
      }
    });

    autoScore = Math.round(autoScore * 100) / 100;
    const newSubmissionId = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newSubmission = {
      id: newSubmissionId, examId, studentId: currentUser.id, studentName: currentUser.name,
      studentClass: currentUser.classId, answers, autoScore, essayScore: 0, totalScore: autoScore,
      status: hasEssay ? 'pending' : 'graded', submittedAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'submissions', newSubmissionId), newSubmission);
      setCurrentView('student_dashboard');
    } catch (error) { console.error(error); }
  };

  const updateSubmissionScore = async (submissionId, essayScore, autoScore) => {
    const totalScore = Math.round((autoScore + Number(essayScore)) * 100) / 100;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'submissions', submissionId), {
        essayScore: Number(essayScore), totalScore, status: 'graded'
      }, { merge: true });
    } catch (error) { console.error(error); }
  };

  const handleAdminQuickLogin = (student) => {
    setOriginalAdmin(currentUser);
    setCurrentUser(student);
    setCurrentView('student_dashboard');
  };

  const handleReturnToAdmin = () => {
    setCurrentUser(originalAdmin);
    setCurrentView('admin_classes');
    setOriginalAdmin(null);
  };

  const handleChangePassword = async (userId, newPassword) => {
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', userId), { password: newPassword });
      if (currentUser?.id === userId) setCurrentUser(prev => ({ ...prev, password: newPassword }));
      return true;
    } catch (error) { return false; }
  };

  const restoreData = async (backupData) => {
    try {
      if (backupData.users) for (const u of backupData.users) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', u.id), u);
      if (backupData.exams) for (const e of backupData.exams) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'exams', e.id), e);
      if (backupData.submissions) for (const s of backupData.submissions) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'submissions', s.id), s);
      alert("Khôi phục toàn bộ dữ liệu thành công!");
    } catch (error) { alert("Đã có lỗi xảy ra khi phục hồi dữ liệu."); }
  };

  if (isInitializing) return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold text-indigo-600 animate-pulse">Đang kết nối dữ liệu...</div>;
  if (currentView === 'login') return <LoginScreen onLogin={handleLogin} onGoRegister={() => setCurrentView('register')} />;
  if (currentView === 'register') return <RegisterScreen onRegister={handleRegister} onGoLogin={() => setCurrentView('login')} />;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <div className="w-full md:w-72 bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col shadow-2xl relative z-20">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/30">
            <Award className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-black tracking-tighter">Bent <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">EduPro</span></h1>
        </div>
        
        <div className="p-5 flex-1">
          <div className="mb-8 px-4 py-3 bg-white/5 rounded-xl border border-white/10 flex items-center gap-3 backdrop-blur-sm">
            <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 p-2 rounded-full shrink-0">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-0.5">{currentUser.role === 'admin' ? 'Giáo viên' : 'Học sinh'}</span>
              <span className="font-black text-slate-100 break-words leading-snug">
                {currentUser.role === 'admin' ? currentUser.name : `${currentUser.name} - ${currentUser.classId ? `Lớp ${currentUser.classId}` : 'Chưa có lớp'}`}
              </span>
            </div>
          </div>

          <nav className="space-y-2">
            {currentUser.role === 'admin' ? (
              <>
                <button onClick={() => setCurrentView('admin_dashboard')} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold ${currentView === 'admin_dashboard' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><BookOpen className="w-5 h-5" /> Quản lý Đề thi</button>
                <button onClick={() => setCurrentView('admin_classes')} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold ${currentView === 'admin_classes' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><Users className="w-5 h-5" /> Quản lý Lớp học</button>
                <button onClick={() => setCurrentView('admin_results')} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold ${currentView === 'admin_results' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><FileText className="w-5 h-5" /> Kết quả Học sinh</button>
                <button onClick={() => setCurrentView('admin_settings')} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold ${currentView === 'admin_settings' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><Settings className="w-5 h-5" /> Cài đặt & Dữ liệu</button>
              </>
            ) : (
              <>
                <button onClick={() => setCurrentView('student_dashboard')} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold ${currentView === 'student_dashboard' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><BookOpen className="w-5 h-5" /> Không gian học tập</button>
                {!originalAdmin && <button onClick={() => setShowChangePassword(true)} className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold text-slate-300 hover:bg-white/10 hover:text-white"><Key className="w-5 h-5" /> Đổi mật khẩu</button>}
              </>
            )}
          </nav>
        </div>

        <div className="p-5 border-t border-white/10">
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-red-500/20 text-slate-300 hover:text-red-400 rounded-xl transition-colors font-bold">
            <LogOut className="w-5 h-5" /> Đăng xuất
          </button>
        </div>
      </div>

      <div className="flex-1 h-screen overflow-y-auto bg-slate-50/50 relative">
        {originalAdmin && (
          <div className="sticky top-0 z-40 bg-amber-500 text-amber-950 px-6 py-3 text-sm font-bold flex justify-between items-center shadow-md">
            <span>Bạn đang xem hệ thống dưới tư cách học sinh: {currentUser.name} - Lớp {currentUser.classId}</span>
            <button onClick={handleReturnToAdmin} className="bg-amber-700 hover:bg-amber-800 text-white px-4 py-1.5 rounded-lg flex items-center gap-2 transition-colors shadow-sm"><ArrowLeftCircle className="w-4 h-4"/> Trở lại Admin</button>
          </div>
        )}
        
        {currentView === 'admin_dashboard' && <AdminExams exams={exams} onSave={saveExam} onDelete={deleteExam} />}
        {currentView === 'admin_classes' && <AdminClasses users={users} onQuickLogin={handleAdminQuickLogin} onChangePassword={handleChangePassword} onBulkRegister={handleBulkRegister} />}
        {currentView === 'admin_results' && <AdminResults exams={exams} submissions={submissions} onGrade={updateSubmissionScore} />}
        {currentView === 'admin_settings' && <AdminSettings users={users} exams={exams} submissions={submissions} onRestore={restoreData} />}
        {currentView === 'student_dashboard' && <StudentDashboard currentUser={currentUser} exams={exams} submissions={submissions.filter(s => s.studentId === currentUser.id)} onTakeExam={(exam) => { setActiveExam(exam); setCurrentView('take_exam'); }} />}
        {currentView === 'take_exam' && activeExam && <ExamTaker exam={activeExam} onSubmit={(answers) => submitExam(activeExam.id, answers)} />}
        
        {showChangePassword && <ChangePasswordModal user={currentUser} isAdmin={false} onClose={() => setShowChangePassword(false)} onChangePassword={handleChangePassword} />}
      </div>
    </div>
  );
}

// ==========================================
// SHARED COMPONENTS
// ==========================================
function ChangePasswordModal({ user, onClose, onChangePassword, isAdmin }) {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isAdmin && oldPass !== user.password) { setError('Mật khẩu cũ không chính xác!'); return; }
    if (newPass.length < 6) { setError('Mật khẩu mới phải có ít nhất 6 ký tự.'); return; }
    
    setIsLoading(true);
    const ok = await onChangePassword(user.id, newPass);
    setIsLoading(false);
    
    if (ok) { setSuccess('Đổi mật khẩu thành công!'); setTimeout(onClose, 1500); } 
    else setError('Đã có lỗi xảy ra. Vui lòng thử lại.');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full animate-in zoom-in-95">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2"><Key className="w-6 h-6 text-indigo-500"/> Đổi mật khẩu</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 transition-colors"><X className="w-6 h-6"/></button>
        </div>
        <p className="text-sm font-medium text-slate-500 mb-6">{isAdmin ? `Bạn đang đổi mật khẩu cho học sinh ` : `Đổi mật khẩu cho tài khoản `}<strong className="text-slate-700">{user.name}</strong></p>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm font-medium rounded-xl border border-red-100">{error}</div>}
        {success && <div className="mb-4 p-3 bg-emerald-50 text-emerald-600 text-sm font-medium rounded-xl border border-emerald-100 flex items-center gap-2"><CheckCircle className="w-4 h-4"/>{success}</div>}

        {!success && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isAdmin && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Mật khẩu cũ</label>
                <input type="password" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" value={oldPass} onChange={e => setOldPass(e.target.value)} placeholder="••••••••" />
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Mật khẩu mới</label>
              <input type="password" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="Tối thiểu 6 ký tự" />
            </div>
            <button type="submit" disabled={isLoading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-3.5 rounded-xl transition-all shadow-lg shadow-indigo-500/30 mt-2">{isLoading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

// ==========================================
// AUTHENTICATION COMPONENTS
// ==========================================
function LoginScreen({ onLogin, onGoRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => { 
    e.preventDefault(); 
    if (!onLogin(username, password)) setError('Tên đăng nhập hoặc mật khẩu không đúng.'); 
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 p-4 relative overflow-hidden">
      <div className="bg-white p-8 sm:p-10 rounded-3xl shadow-2xl shadow-indigo-100/50 w-full max-w-md border border-white/50 backdrop-blur-sm z-10">
        <div className="text-center mb-10">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/30 rotate-3"><Award className="w-10 h-10 text-white -rotate-3" /></div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Đăng nhập</h2>
          <p className="text-slate-500 mt-2 font-medium">Hệ thống Thi & Kiểm tra Trực tuyến</p>
        </div>
        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm font-medium rounded-xl border border-red-100 flex items-center gap-2"><AlertCircle className="w-5 h-5"/> {error}</div>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tên đăng nhập</label>
            <div className="relative group">
              <User className="w-5 h-5 text-slate-400 absolute left-4 top-3.5 group-focus-within:text-indigo-500" />
              <input 
                type="text" 
                required 
                className="pl-12 w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" 
                value={username} 
                onChange={e => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())} 
                placeholder="Ví dụ: hoangthanh3a" 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Mật khẩu</label>
            <div className="relative group">
              <Lock className="w-5 h-5 text-slate-400 absolute left-4 top-3.5 group-focus-within:text-indigo-500" />
              <input 
                type="password" 
                required 
                className="pl-12 w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder="••••••••" 
              />
            </div>
          </div>
          <button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold p-4 rounded-xl transition-all shadow-lg shadow-indigo-500/30">Vào hệ thống</button>
        </form>
        <div className="mt-8 text-center text-slate-500 font-medium border-t border-slate-100 pt-6">Học sinh chưa có tài khoản? <button onClick={onGoRegister} className="text-indigo-600 hover:text-indigo-800 font-black transition-colors ml-1 hover:underline">Đăng ký ngay</button></div>
      </div>
    </div>
  );
}

function RegisterScreen({ onRegister, onGoLogin }) {
  const [name, setName] = useState(''); 
  const [username, setUsername] = useState(''); 
  const [password, setPassword] = useState('');
  const [classId, setClassId] = useState(''); 
  const [gender, setGender] = useState(''); 
  const [dob, setDob] = useState('');
  const [error, setError] = useState(''); 
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(!classId || !gender || !dob) return setError("Vui lòng điền đầy đủ các thông tin bắt buộc.");
    setIsLoading(true);
    const success = await onRegister(username, password, name, classId, gender, dob);
    if (!success) { 
      setError('Tên đăng nhập đã tồn tại hoặc không hợp lệ.'); 
      setIsLoading(false); 
    }
  };
  const classOptions = ['3A', '3B', '3C', '4A', '4B', '4C', '5A', '5B', '5C'];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 p-4 relative overflow-hidden">
      <div className="bg-white p-8 sm:p-10 rounded-3xl shadow-2xl shadow-emerald-100/50 w-full max-w-lg border border-white/50 z-10 my-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Tạo tài khoản</h2>
          <p className="text-slate-500 mt-2 font-medium">Bắt đầu không gian học tập của bạn</p>
        </div>
        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm font-medium rounded-xl border border-red-100">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Họ và tên</label>
            <input type="text" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" value={name} onChange={e => setName(e.target.value)} placeholder="Nguyễn Văn A" />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-bold text-slate-700 mb-2">Khối / Lớp</label>
              <select required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700" value={classId} onChange={e => setClassId(e.target.value)}>
                <option value="" disabled>Chọn lớp</option>
                {classOptions.map(c => <option key={c} value={c}>Lớp {c}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-bold text-slate-700 mb-2">Giới tính</label>
              <select required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700" value={gender} onChange={e => setGender(e.target.value)}>
                <option value="" disabled>Giới tính</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Ngày sinh</label>
            <input type="date" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700" value={dob} onChange={e => setDob(e.target.value)} />
          </div>
          <div className="pt-2 border-t border-slate-100">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 mt-2">Tên đăng nhập tùy chọn</label>
              <input 
                type="text" 
                required 
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" 
                value={username} 
                onChange={e => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())} 
                placeholder="Ví dụ: hoangthanh3a (viết liền không dấu)" 
              />
            </div>
            <div className="mt-5">
              <label className="block text-sm font-bold text-slate-700 mb-2">Mật khẩu</label>
              <input type="password" required className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
          </div>
          <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold p-4 rounded-xl shadow-lg mt-4 disabled:opacity-70">
            {isLoading ? 'Đang tạo...' : 'Đăng ký tài khoản'}
          </button>
        </form>
        <div className="mt-8 text-center text-slate-500 border-t border-slate-100 pt-6">Đã có tài khoản? <button onClick={onGoLogin} className="text-emerald-600 font-black hover:underline">Đăng nhập</button></div>
      </div>
    </div>
  );
}

// ==========================================
// ADMIN CLASSES & EXAMS
// ==========================================
function AdminClasses({ users, onQuickLogin, onChangePassword, onBulkRegister }) {
  const [selectedGrade, setSelectedGrade] = useState('3');
  const [selectedClass, setSelectedClass] = useState('A');
  const [studentToChangePass, setStudentToChangePass] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const students = users.filter(u => u.role === 'student');
  const grades = ['3', '4', '5'];
  const classSections = ['A', 'B', 'C'];
  const targetClassId = `${selectedGrade}${selectedClass}`;
  const filteredStudents = students.filter(s => s.classId === targetClassId);

  return (
    <div className="p-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Quản lý Lớp học</h2>
          <p className="text-slate-500 mt-2 font-medium">Theo dõi và quản lý thông tin học sinh theo lớp</p>
        </div>
        <button onClick={() => setShowImportModal(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 shadow-lg font-bold">
          <Upload className="w-5 h-5" /> Nhập danh sách Excel
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[500px]">
        <div className="bg-slate-50/80 border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex gap-2 p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
            {grades.map(grade => (
              <button 
                key={grade} 
                onClick={() => { setSelectedGrade(grade); setSelectedClass('A'); }} 
                className={`px-6 py-2 rounded-lg font-bold text-sm ${selectedGrade === grade ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500'}`}
              >
                Khối {grade}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            {classSections.map(section => {
              const classLabel = `${selectedGrade}${section}`;
              const count = students.filter(s => s.classId === classLabel).length;
              return (
                <button 
                  key={section} 
                  onClick={() => setSelectedClass(section)} 
                  className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 border-2 ${selectedClass === section ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  <GraduationCap className="w-4 h-4" /> Lớp {classLabel}
                  <span className={`px-2 py-0.5 rounded-full text-xs ${selectedClass === section ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 p-6 bg-white">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-800">Danh sách học sinh Lớp {targetClassId}</h3>
            <div className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg">Tổng số: {filteredStudents.length} học sinh</div>
          </div>
          
          {filteredStudents.length === 0 ? (
            <div className="py-20 text-center flex flex-col items-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4"><Users className="w-10 h-10 text-slate-300" /></div>
              <p className="text-slate-500 font-medium">Chưa có học sinh nào đăng ký vào lớp {targetClassId}.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm font-bold uppercase">
                    <th className="p-4 w-16 text-center">STT</th>
                    <th className="p-4">Họ và Tên</th>
                    <th className="p-4">Tên đăng nhập</th>
                    <th className="p-4">Giới tính</th>
                    <th className="p-4">Ngày sinh</th>
                    <th className="p-4 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.sort((a,b) => a.name.localeCompare(b.name)).map((student, idx) => (
                    <tr key={student.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="p-4 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-4 font-bold text-slate-800">{student.name}</td>
                      <td className="p-4 font-medium text-slate-600 font-mono text-sm">{student.username}</td>
                      <td className="p-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${student.gender === 'Nam' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'}`}>{student.gender}</span>
                      </td>
                      <td className="p-4 font-medium text-slate-600 text-sm">{student.dob ? new Date(student.dob).toLocaleDateString('vi-VN') : '---'}</td>
                      <td className="p-4 flex gap-2 justify-center">
                        <button onClick={() => onQuickLogin(student)} className="p-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg shadow-sm" title="Đăng nhập nhanh"><UserCheck className="w-5 h-5" /></button>
                        <button onClick={() => setStudentToChangePass(student)} className="p-2 bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg shadow-sm" title="Đổi mật khẩu"><Key className="w-5 h-5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {studentToChangePass && <ChangePasswordModal user={studentToChangePass} isAdmin={true} onClose={() => setStudentToChangePass(null)} onChangePassword={onChangePassword} />}
      {showImportModal && <ImportStudentsModal onClose={() => setShowImportModal(false)} onImport={onBulkRegister} />}
    </div>
  );
}

function ImportStudentsModal({ onClose, onImport }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsProcessing(true); setErrorMsg(''); setSuccessMsg('');

    try {
      const XLSX = await import('https://esm.sh/xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      if (!jsonData || jsonData.length === 0) { setErrorMsg('File Excel trống.'); setIsProcessing(false); return; }

      const studentsToImport = []; let rowErrors = [];
      jsonData.forEach((row, index) => {
        const name = row['Họ và Tên'] || row['Name'] || row['name'] || '';
        const username = row['Tên đăng nhập'] || row['Username'] || row['username'] || '';
        const password = row['Mật khẩu'] || row['Password'] || row['password'] || '123456';
        const classId = row['Lớp'] || row['Class'] || row['class'] || '';
        const gender = row['Giới tính'] || row['Gender'] || row['gender'] || 'Nam';
        let dob = row['Ngày sinh'] || row['DOB'] || row['dob'] || '2015-01-01';

        if (typeof dob === 'number') {
           const excelEpoch = new Date(1899, 11, 30);
           dob = new Date(excelEpoch.getTime() + dob * 86400000).toISOString().split('T')[0];
        }

        if (!name.trim() || !username.trim() || !classId.trim()) rowErrors.push(`Dòng ${index + 2}: Thiếu Họ Tên, Username hoặc Lớp.`);
        else studentsToImport.push({ name: String(name).trim(), username: String(username).trim().replace(/\s+/g, '').toLowerCase(), password: String(password).trim(), classId: String(classId).trim().replace(/lớp\s*/i, '').toUpperCase(), gender: String(gender).trim(), dob: String(dob).trim() });
      });

      if (rowErrors.length > 0) setErrorMsg(`Phát hiện lỗi:\n${rowErrors.slice(0,5).join('\n')}`);
      else if (studentsToImport.length > 0) {
        const result = await onImport(studentsToImport);
        if (result.errorCount > 0) { setErrorMsg(`Đã tạo ${result.successCount}, lỗi ${result.errorCount}.\n${result.errors.slice(0,3).join('\n')}`); setSuccessMsg("Hoàn tất có kèm lỗi."); }
        else { setSuccessMsg(`Thành công tạo ${result.successCount} tài khoản!`); setTimeout(onClose, 2000); }
      } else setErrorMsg('Không tìm thấy dữ liệu.');
    } catch (err) { setErrorMsg('Lỗi đọc file Excel.'); }
    finally { setIsProcessing(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const downloadTemplate = async () => {
    try {
      const XLSX = await import('https://esm.sh/xlsx');
      const headers = ['Họ và Tên', 'Tên đăng nhập', 'Mật khẩu', 'Lớp', 'Giới tính', 'Ngày sinh'];
      const sampleData = [
        ['Nguyễn Văn An', 'nguyenvanan3a', '123456', '3A', 'Nam', '2015-05-15'],
        ['Trần Thị Bình', 'tranthibinh3a', '123456', '3A', 'Nữ', '2015-08-20']
      ];
      
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Danh_Sach");
      
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'Mau_Danh_Sach_Hoc_Sinh.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      alert("Không thể tải file mẫu lúc này. Vui lòng thử lại.");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
        <div className="px-6 py-4 border-b flex justify-between items-center"><h3 className="font-black text-xl text-emerald-700">Tạo tài khoản từ Excel</h3><button onClick={onClose} className="p-2 text-slate-400 hover:text-red-500"><X className="w-6 h-6"/></button></div>
        {errorMsg && <div className="bg-red-50 text-red-700 p-4 font-bold whitespace-pre-wrap border-l-4 border-red-500 m-4">{errorMsg}</div>}
        {successMsg && <div className="bg-emerald-50 text-emerald-700 p-4 font-bold border-l-4 border-emerald-500 m-4">{successMsg}</div>}
        <div className="p-6 flex-1 flex flex-col gap-6">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-2">Bước 1: Tải file mẫu</h4>
            <button onClick={downloadTemplate} className="bg-white border text-emerald-700 px-4 py-2 rounded-xl font-bold flex items-center gap-2"><Download className="w-4 h-4"/> Tải File Excel Mẫu (.xlsx)</button>
          </div>
          <div className="bg-emerald-50 rounded-2xl border-2 border-dashed border-emerald-200 p-6 text-center">
            <h4 className="font-bold text-emerald-900 mb-4">Bước 2: Tải file danh sách lên</h4>
            <input type="file" accept=".xlsx,.csv" onChange={handleFileUpload} className="hidden" id="excel-upload" ref={fileInputRef} disabled={isProcessing}/>
            <label htmlFor="excel-upload" className="cursor-pointer bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold inline-flex items-center gap-2">{isProcessing ? 'Đang tạo...' : 'Chọn File & Bắt đầu'}</label>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminExams({ exams, onSave, onDelete }) {
  const [editingExam, setEditingExam] = useState(null);
  const [examToDelete, setExamToDelete] = useState(null);

  if (editingExam) return <ExamBuilder initialExam={editingExam} onSave={(e) => { onSave(e); setEditingExam(null); }} onCancel={() => setEditingExam(null)} />;

  return (
    <div className="p-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div><h2 className="text-3xl font-black text-slate-800">Kho Đề Thi</h2></div>
        <button onClick={() => setEditingExam({ id: `exam_${Date.now()}`, title: '', description: '', duration: 60, questions: [], targetGrades: ['3', '4', '5'] })} className="bg-indigo-600 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-bold"><Plus className="w-5 h-5" /> Tạo đề thi mới</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {exams.length === 0 ? <div className="col-span-full py-16 text-center">Chưa có đề thi nào</div> : exams.map(exam => (
            <div key={exam.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col group">
              <div className="p-6 flex-1">
                <h3 className="text-xl font-bold text-slate-800 mb-2 line-clamp-2">{exam.title}</h3>
                <div className="flex items-center gap-4 text-sm font-semibold text-slate-600 bg-slate-50 p-3 rounded-xl mb-4"><span className="flex items-center gap-1.5"><FileText className="w-4 h-4 text-indigo-500" /> {exam.questions.length} câu</span><span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-amber-500" /> {exam.duration} phút</span></div>
              </div>
              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50">
                <button onClick={() => setEditingExam(exam)} className="text-indigo-600 bg-indigo-50 px-4 py-2 rounded-lg font-bold shadow-sm">Sửa</button>
                <button onClick={() => setExamToDelete(exam.id)} className="text-red-600 bg-red-50 px-4 py-2 rounded-lg font-bold shadow-sm">Xóa</button>
              </div>
            </div>
        ))}
      </div>
      {examToDelete && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full"><h3 className="text-xl font-bold mb-4 text-center">Xác nhận xóa?</h3><div className="flex gap-4"><button onClick={() => setExamToDelete(null)} className="px-6 py-3 bg-slate-100 rounded-xl w-full font-bold">Hủy</button><button onClick={() => { onDelete(examToDelete); setExamToDelete(null); }} className="px-6 py-3 bg-red-600 text-white rounded-xl w-full font-bold">Xóa</button></div></div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// EXAM BUILDER & AI TOOLS
// ==========================================
function ExamBuilder({ initialExam, onSave, onCancel }) {
  const [exam, setExam] = useState(initialExam);
  const [activeTab, setActiveTab] = useState('info'); 
  const [showImport, setShowImport] = useState(false);
  const [showAIGen, setShowAIGen] = useState(false);

  const updateExam = (field, value) => setExam({ ...exam, [field]: value });
  
  const addQuestion = (type) => {
    const newQ = { id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, type, text: '', points: 1 };
    if (type === 'mcq') { newQ.options = ['', '', '', '']; newQ.correctAnswer = 0; }
    if (type === 'tf') { newQ.correctAnswer = 'true'; }
    if (type === 'matching') { newQ.pairs = [{ left: '', right: '' }, { left: '', right: '' }]; }
    if (type === 'fill_blank') { newQ.text = 'Điền vào chỗ trống: [Đáp án]'; } 
    setExam({ ...exam, questions: [...exam.questions, newQ] }); 
    setActiveTab('questions');
  };

  const updateQuestion = (qId, updates) => {
    setExam({ ...exam, questions: exam.questions.map(q => q.id === qId ? { ...q, ...updates } : q) });
  };
  
  const deleteQuestion = (qId) => {
    setExam({ ...exam, questions: exam.questions.filter(q => q.id !== qId) });
  };
  
  const handleSave = () => { 
    if (!exam.title.trim()) { alert('Nhập tên đề thi.'); return; } 
    onSave(exam); 
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {showImport && <ImportModal onClose={() => setShowImport(false)} onImport={(qs) => { setExam({...exam, questions: [...exam.questions, ...qs]}); setActiveTab('questions'); }} />}
      {showAIGen && <AIGeneratorModal onClose={() => setShowAIGen(false)} onImport={(qs) => { setExam({...exam, questions: [...exam.questions, ...qs]}); setActiveTab('questions'); }} />}
      
      <div className="bg-white px-8 py-4 border-b flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-4"><button onClick={onCancel} className="font-medium px-3 py-1.5 bg-slate-100 rounded-lg">Quay lại</button><h2 className="text-xl font-bold">{initialExam.title ? 'Sửa Đề' : 'Tạo Đề'}</h2></div>
        <button onClick={handleSave} className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold">Lưu Đề Thi</button>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex justify-center">
            <div className="flex space-x-2 bg-white p-1.5 rounded-2xl shadow-sm border">
              <button onClick={() => setActiveTab('info')} className={`px-6 py-2.5 rounded-xl font-bold ${activeTab === 'info' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500'}`}>Thông tin</button>
              <button onClick={() => setActiveTab('questions')} className={`px-6 py-2.5 rounded-xl font-bold ${activeTab === 'questions' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500'}`}>Câu hỏi ({exam.questions.length})</button>
            </div>
          </div>
          
          {activeTab === 'info' && (
            <div className="bg-white p-8 rounded-3xl shadow-sm space-y-6 border">
              <div>
                <label className="font-bold mb-2 block">Tên đề thi *</label>
                <input type="text" className="w-full p-4 border rounded-xl" value={exam.title} onChange={e => updateExam('title', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <label className="font-bold mb-3 block">Giao bài cho Khối *</label>
                  <div className="flex gap-4">
                    {['3','4','5'].map(g => (
                      <label key={g} className="flex gap-2 items-center">
                        <input 
                          type="checkbox" 
                          checked={(exam.targetGrades||['3','4','5']).includes(g)} 
                          onChange={()=>{ 
                            const curr = exam.targetGrades||['3','4','5']; 
                            updateExam('targetGrades', curr.includes(g) ? (curr.length>1 ? curr.filter(x=>x!==g) : curr) : [...curr, g]); 
                          }} 
                          className="w-5 h-5"
                        /> Khối {g}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="font-bold mb-2 block">Thời gian (Phút)</label>
                  <input type="number" min="1" className="w-full p-4 border rounded-xl" value={exam.duration} onChange={e => updateExam('duration', Number(e.target.value))} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'questions' && (
            <div className="space-y-6">
              <div className="flex gap-3 bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                <button onClick={() => setShowAIGen(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold flex gap-2"><Sparkles className="w-4 h-4"/> AI Tạo câu hỏi</button>
                <button onClick={() => setShowImport(true)} className="bg-white text-indigo-600 border border-indigo-200 px-4 py-2 rounded-xl font-bold flex gap-2"><Upload className="w-4 h-4"/> Nhập file Word/TXT</button>
              </div>
              
              {exam.questions.map((q, index) => (
                <div key={q.id} className="bg-white p-6 rounded-3xl shadow-sm border relative">
                  <button onClick={() => deleteQuestion(q.id)} className="absolute top-4 right-4 text-red-500"><Trash2 className="w-5 h-5"/></button>
                  <div className="font-black text-indigo-700 mb-4 flex gap-4">
                    Câu {index+1} 
                    <input type="number" className="w-16 border rounded text-center font-normal" value={q.points} onChange={e => updateQuestion(q.id, { points: Number(e.target.value) })}/> điểm
                  </div>
                  <textarea className="w-full p-4 border rounded-xl mb-4 font-bold" value={q.text} onChange={e => updateQuestion(q.id, { text: e.target.value })}></textarea>
                  
                  {q.type === 'mcq' && q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-3 mb-2">
                      <input type="radio" checked={q.correctAnswer===oIdx} onChange={() => updateQuestion(q.id, { correctAnswer: oIdx })} className="w-5 h-5 accent-emerald-500"/>
                      <input type="text" className="flex-1 p-2 border rounded-lg" value={opt} onChange={e => { const n = [...q.options]; n[oIdx]=e.target.value; updateQuestion(q.id, {options: n}); }}/>
                    </div>
                  ))}
                  
                  {q.type === 'tf' && (
                    <div className="flex gap-4">
                      <label className="flex gap-2"><input type="radio" checked={q.correctAnswer==='true'} onChange={() => updateQuestion(q.id, {correctAnswer: 'true'})} /> ĐÚNG</label>
                      <label className="flex gap-2"><input type="radio" checked={q.correctAnswer==='false'} onChange={() => updateQuestion(q.id, {correctAnswer: 'false'})} /> SAI</label>
                    </div>
                  )}
                  
                  {q.type === 'matching' && q.pairs.map((p, pIdx) => (
                    <div key={pIdx} className="flex gap-2 mb-2">
                      <input type="text" value={p.left} onChange={e=>{const n=[...q.pairs];n[pIdx].left=e.target.value; updateQuestion(q.id, {pairs: n});}} className="flex-1 border p-2"/>
                      <input type="text" value={p.right} onChange={e=>{const n=[...q.pairs];n[pIdx].right=e.target.value; updateQuestion(q.id, {pairs: n});}} className="flex-1 border p-2"/>
                      <button onClick={() => updateQuestion(q.id, {pairs: q.pairs.filter((_,i)=>i!==pIdx)})}><Trash2 className="w-4 h-4 text-red-500"/></button>
                    </div>
                  ))}
                </div>
              ))}
              
              <div className="flex flex-wrap gap-2 justify-center bg-white p-6 rounded-3xl border">
                <button onClick={()=>addQuestion('mcq')} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Trắc nghiệm</button>
                <button onClick={()=>addQuestion('tf')} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Đúng/Sai</button>
                <button onClick={()=>addQuestion('fill_blank')} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Điền khuyết</button>
                <button onClick={()=>addQuestion('matching')} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Nối ghép</button>
                <button onClick={()=>addQuestion('essay')} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Tự luận</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ImportModal({ onClose, onImport }) {
  const [text, setText] = useState(''); const [isProcessing, setIsProcessing] = useState(false);
  const handleFileUpload = async (e) => {
    const file = e.target.files[0]; if(!file) return; setIsProcessing(true);
    try {
      if (file.name.endsWith('.txt')) setText(await file.text());
      else if (file.name.endsWith('.docx')) {
        const mammothModule = await import('https://esm.sh/mammoth@1.6.0');
        const result = await mammothModule.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        if(result.value) setText(result.value);
      }
    } catch(e) { alert("Lỗi đọc file"); } finally { setIsProcessing(false); }
  };
  const handleParse = () => {
    const blocks = text.split(/\n\s*\n/); const qs = [];
    blocks.forEach(b => {
      const lines = b.trim().split('\n'); if(!lines.length) return;
      const f = lines[0].toLowerCase(); const newQ = { id: `q_${Date.now()}_${Math.random()}`, points: 1 };
      if(f.includes('tự luận')) { newQ.type='essay'; newQ.text=lines.slice(1).join('\n'); qs.push(newQ); }
      else if (f.includes('điền khuyết')||b.includes('[')) { newQ.type='fill_blank'; newQ.text=lines.join('\n'); qs.push(newQ); }
      else {
        const opts=[], txts=[]; let ans=null;
        lines.forEach(l => {
          const t = l.trim();
          if(t.match(/^[A-D][\.\)]\s*/i)) opts.push(t.replace(/^[A-D][\.\)]\s*/i,''));
          else if(t.match(/^Đáp án:\s*/i)) ans = t.replace(/^Đáp án:\s*/i,'').trim();
          else if(!t.toLowerCase().includes('dạng:')) txts.push(t);
        });
        newQ.text = txts.join('\n');
        if(opts.length > 0) { newQ.type='mcq'; newQ.options=opts.slice(0,4); const map={'A':0,'B':1,'C':2,'D':3}; newQ.correctAnswer=map[ans]||0; qs.push(newQ); }
        else if (ans && ['đúng','sai','true','false'].includes(ans.toLowerCase())) { newQ.type='tf'; newQ.correctAnswer=['đúng','true'].includes(ans.toLowerCase())?'true':'false'; qs.push(newQ); }
        else { newQ.type='essay'; qs.push(newQ); }
      }
    });
    if(qs.length) { onImport(qs); onClose(); } else alert("Không tìm thấy câu hỏi hợp lệ");
  };
  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-4xl p-6 flex flex-col max-h-[90vh]"><div className="flex justify-between mb-4"><h3 className="font-bold text-xl">Nhập file Word/TXT</h3><button onClick={onClose}><X/></button></div><input type="file" accept=".txt,.docx" onChange={handleFileUpload} className="mb-4"/><textarea value={text} onChange={e=>setText(e.target.value)} className="w-full h-64 border p-4 rounded-xl mb-4 font-mono"></textarea><button onClick={handleParse} className="bg-indigo-600 text-white font-bold py-3 rounded-xl">Tạo câu hỏi</button></div>
    </div>
  );
}

// ==========================================
// AI GENERATOR MODAL
// ==========================================
function AIGeneratorModal({ onClose, onImport }) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [targetGrade, setTargetGrade] = useState('all');
  const [selectedTypes, setSelectedTypes] = useState({
    mcq: true, tf: true, fill_blank: true, matching: true, essay: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTypeToggle = (typeKey) => {
    setSelectedTypes(prev => ({ ...prev, [typeKey]: !prev[typeKey] }));
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setErrorMsg('Vui lòng nhập chủ đề hoặc dán nội dung tài liệu học tập.');
      return;
    }

    const activeTypes = Object.keys(selectedTypes).filter(k => selectedTypes[k]);
    if (activeTypes.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất một dạng câu hỏi cho AI.');
      return;
    }
    
    setIsLoading(true);
    setErrorMsg('');

    try {
      const apiKey = ""; 
      
      const typeDescriptions = {
        mcq: 'mcq (Trắc nghiệm)',
        tf: 'tf (Đúng/Sai)',
        fill_blank: 'fill_blank (Điền khuyết)',
        matching: 'matching (Nối ghép)',
        essay: 'essay (Tự luận)'
      };
      const allowedTypesStr = activeTypes.map(t => typeDescriptions[t]).join(', ');
      const gradeContext = targetGrade === 'all' ? 'tiểu học (lớp 3, 4, 5)' : `lớp ${targetGrade}`;

      const systemPrompt = `Bạn là một giáo viên chuyên nghiệp. Nhiệm vụ của bạn là tạo các câu hỏi kiểm tra bằng tiếng Việt dựa trên chủ đề hoặc tài liệu mà người dùng cung cấp. BẠN CHỈ ĐƯỢC PHÉP TẠO CÁC DẠNG CÂU HỎI SAU: ${allowedTypesStr}. Hãy tạo câu hỏi với nội dung, từ vựng và độ khó ĐẶC BIỆT PHÙ HỢP VỚI TRÌNH ĐỘ HỌC SINH ${gradeContext.toUpperCase()}. Phân bổ hợp lý số lượng câu hỏi vào các dạng đã chọn.`;
      
      const userPrompt = `Hãy tạo chính xác ${count} câu hỏi chất lượng về chủ đề/nội dung sau:\n\n${topic}\n\nYêu cầu định dạng bắt buộc:\n- Đối với dạng Trắc nghiệm (mcq), trường correctAnswerString phải là '0', '1', '2' hoặc '3' tương ứng với vị trí đúng.\n- Đối với Đúng/Sai (tf), correctAnswerString là 'true' hoặc 'false'.\n- Đối với Điền khuyết (fill_blank), đánh dấu chính xác từ cần điền trong ngoặc vuông [từ cần điền] ngay trong nội dung câu hỏi.`;

      const payload = {
        contents: [{ parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                type: { type: "STRING", description: "mcq, tf, fill_blank, matching, essay" },
                text: { type: "STRING", description: "Nội dung câu hỏi" },
                points: { type: "NUMBER", description: "Điểm, mặc định là 1" },
                options: { type: "ARRAY", items: { type: "STRING" }, description: "4 lựa chọn nếu là mcq" },
                correctAnswerString: { type: "STRING", description: "Chỉ mục '0','1','2','3' cho mcq hoặc 'true'/'false' cho tf" },
                pairs: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: { left: { type: "STRING" }, right: { type: "STRING" } }
                  }
                }
              },
              required: ["type", "text", "points"]
            }
          }
        }
      };

      let data = null;
      let retries = 0;
      const delays = [1000, 2000, 4000, 8000, 16000];

      while (retries < 6) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
          data = await res.json();
          break; 
        } catch (err) {
          if (retries >= 5) throw err;
          await new Promise(r => setTimeout(r, delays[retries]));
          retries++;
        }
      }

      if (!data?.candidates?.[0]?.content?.parts?.[0]?.text) throw new Error("API không trả về dữ liệu.");

      const jsonText = data.candidates[0].content.parts[0].text;
      const rawQuestions = JSON.parse(jsonText);

      const finalQuestions = rawQuestions.map(q => {
        const parsedQ = { id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, ...q };
        if (q.type === 'mcq') parsedQ.correctAnswer = parseInt(q.correctAnswerString || '0', 10);
        else if (q.type === 'tf') parsedQ.correctAnswer = q.correctAnswerString === 'false' ? 'false' : 'true';
        delete parsedQ.correctAnswerString;
        return parsedQ;
      });

      onImport(finalQuestions);
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg('Quá trình kết nối AI thất bại. Vui lòng thử lại sau giây lát.');
    } finally {
      setIsLoading(false);
    }
  };

  const typeLabels = { mcq: 'Trắc nghiệm', tf: 'Đúng / Sai', fill_blank: 'Điền khuyết', matching: 'Nối ghép', essay: 'Tự luận' };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-purple-50 to-indigo-50">
          <div className="flex items-center gap-3 text-indigo-900">
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 p-2.5 rounded-xl shadow-md"><Sparkles className="w-5 h-5 text-white" /></div>
            <h3 className="font-black text-xl tracking-tight">AI Trợ Giảng Tạo Câu Hỏi</h3>
          </div>
          <button onClick={onClose} disabled={isLoading} className="p-2 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-50"><X className="w-6 h-6"/></button>
        </div>
    
        {errorMsg && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 m-6 mb-0 text-red-700 text-sm font-bold animate-in fade-in flex items-center gap-2 rounded-r-xl">
            <AlertCircle className="w-5 h-5"/> {errorMsg}
          </div>
        )}
        
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Chủ đề hoặc Nội dung bài học</label>
            <textarea disabled={isLoading} className="w-full h-[120px] p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-purple-400 focus:ring-4 focus:ring-purple-500/10 outline-none resize-none font-medium text-slate-700 leading-relaxed transition-all disabled:opacity-50" placeholder="Ví dụ: Tạo câu hỏi ôn tập lịch sử Việt Nam giai đoạn 1945 - 1954..." value={topic} onChange={e => setTopic(e.target.value)}></textarea>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Độ khó / Dành cho Khối</label>
              <select disabled={isLoading} value={targetGrade} onChange={e => setTargetGrade(e.target.value)} className="w-full p-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl focus:bg-white focus:border-purple-400 outline-none font-bold text-slate-700 cursor-pointer transition-all disabled:opacity-50">
                <option value="all">Mọi lứa tuổi / Tiểu học chung</option><option value="3">Dành cho Khối 3</option><option value="4">Dành cho Khối 4</option><option value="5">Dành cho Khối 5</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Số lượng câu hỏi tạo ra</label>
              <div className="flex items-center gap-3">
                 <input type="number" min="1" max="20" disabled={isLoading} className="w-24 p-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:bg-white focus:border-purple-400 outline-none font-black text-lg text-slate-700 text-center transition-all disabled:opacity-50" value={count} onChange={e => setCount(Number(e.target.value))} />
                 <span className="text-sm font-medium text-slate-500 italic">(Tối đa 20 câu)</span>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-2">Tùy chọn Dạng câu hỏi</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(typeLabels).map(([key, label]) => (
                  <button key={key} disabled={isLoading} onClick={() => handleTypeToggle(key)} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-2 flex items-center gap-1.5 disabled:opacity-50 ${selectedTypes[key] ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'}`}>
                    <div className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border ${selectedTypes[key] ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 bg-slate-100'}`}>{selectedTypes[key] && <CheckCircle className="w-2.5 h-2.5" />}</div>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button onClick={onClose} disabled={isLoading} className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50">Hủy bỏ</button>
          <button onClick={handleGenerate} disabled={isLoading} className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black rounded-xl shadow-lg shadow-indigo-500/30 transition-all flex items-center gap-2 disabled:opacity-70">
            {isLoading ? <><Loader2 className="w-5 h-5 animate-spin"/> AI Đang suy nghĩ...</> : <><Bot className="w-5 h-5"/> Sinh câu hỏi với AI</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// RESULTS & SETTINGS
// ==========================================
function AdminResults({ exams, submissions, onGrade }) {
  const [selectedSub, setSelectedSub] = useState(null);
  if (selectedSub) return <SubmissionGrader submission={selectedSub} exam={exams.find(e=>e.id===selectedSub.examId)} onBack={() => setSelectedSub(null)} onGrade={(s) => onGrade(selectedSub.id, s, selectedSub.autoScore)} />;
  
  const exportToExcel = () => {
    let tableHtml = '<table border="1"><thead><tr><th style="background-color: #4f46e5; color: white;">Học sinh</th><th style="background-color: #4f46e5; color: white;">Lớp</th><th style="background-color: #4f46e5; color: white;">Đề thi</th><th style="background-color: #4f46e5; color: white;">Tổng điểm</th><th style="background-color: #4f46e5; color: white;">Hạnh kiểm</th></tr></thead><tbody>';
    submissions.forEach(sub => {
      const e = exams.find(ex => ex.id === sub.examId);
      const c = sub.totalScore >= 9 ? 'T' : (sub.totalScore >= 6 ? 'H' : 'C');
      tableHtml += `<tr><td>${sub.studentName}</td><td style="text-align:center;">${sub.studentClass||''}</td><td>${e?.title||''}</td><td style="font-weight:bold;text-align:center;">${sub.totalScore}</td><td style="font-weight:bold;text-align:center;">${c}</td></tr>`;
    });
    const blob = new Blob([`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /></head><body>${tableHtml}</tbody></table></body></html>`], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'KetQua.xls'; link.click();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto animate-in fade-in">
      <div className="flex justify-between mb-8"><h2 className="text-3xl font-black">Kết quả Học sinh</h2><button onClick={exportToExcel} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold">Xuất Excel</button></div>
      <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead><tr className="bg-slate-50 border-b font-bold"><th className="p-4">Học sinh</th><th className="p-4">Lớp</th><th className="p-4">Điểm</th><th className="p-4">Hạnh kiểm</th><th className="p-4">Thao tác</th></tr></thead>
          <tbody>
            {submissions.sort((a,b)=>new Date(b.submittedAt)-new Date(a.submittedAt)).map(s => {
              const c = s.totalScore >= 9 ? 'T' : (s.totalScore >= 6 ? 'H' : 'C');
              return (
                <tr key={s.id} className="border-b">
                  <td className="p-4 font-bold">{s.studentName}</td><td className="p-4">{s.studentClass}</td><td className="p-4 font-black text-indigo-600">{s.totalScore}</td><td className="p-4 font-black">{c}</td>
                  <td className="p-4"><button onClick={()=>setSelectedSub(s)} className="text-indigo-600 font-bold bg-indigo-50 px-4 py-2 rounded-xl">Chi tiết</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SubmissionGrader({ submission, exam, onBack, onGrade }) {
  const [essayScore, setEssayScore] = useState(submission.essayScore || 0);
  if (!exam) return <div>Đề đã xóa. <button onClick={onBack}>Quay lại</button></div>;
  const hasEssay = exam.questions.some(q => q.type === 'essay');
  return (
    <div className="p-8 max-w-4xl mx-auto"><button onClick={onBack} className="mb-4 font-bold bg-white px-4 py-2 rounded-xl border shadow-sm">Quay lại</button><div className="bg-white p-6 rounded-3xl shadow-sm border mb-6 flex gap-8"><div>Học sinh: <b className="text-xl">{submission.studentName}</b></div><div>Tổng điểm: <b className="text-xl text-indigo-600">{submission.totalScore}</b></div></div>
      <div className="space-y-4">
        {exam.questions.map((q, i) => (
          <div key={q.id} className="bg-white p-6 rounded-xl border"><b>Câu {i+1}: {q.text}</b><div className="mt-2 text-slate-600">Trả lời: <span className="font-bold text-indigo-700">{submission.answers[q.id] || '(Trống)'}</span></div></div>
        ))}
      </div>
      {hasEssay && <div className="mt-6 p-6 bg-indigo-50 rounded-xl border flex gap-4"><input type="number" value={essayScore} onChange={e=>setEssayScore(e.target.value)} className="w-32 p-3 font-bold rounded-xl" placeholder="Điểm TL"/><button onClick={()=>onGrade(essayScore)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold">Lưu điểm</button></div>}
    </div>
  );
}

function AdminSettings({ users, exams, submissions, onRestore }) {
  const fileInputRef = useRef(null);
  const handleExport = () => { const blob = new Blob([JSON.stringify({ users, exams, submissions })], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'Backup.json'; link.click(); };
  const handleImport = (e) => { const file = e.target.files[0]; if(!file) return; const reader = new FileReader(); reader.onload = async (event) => { await onRestore(JSON.parse(event.target.result)); }; reader.readAsText(file); };
  return (
    <div className="p-8 max-w-4xl mx-auto"><h2 className="text-3xl font-black mb-8">Sao lưu & Phục hồi</h2><div className="grid grid-cols-2 gap-6"><div className="bg-white p-8 rounded-3xl border shadow-sm text-center"><button onClick={handleExport} className="bg-indigo-600 text-white font-bold w-full py-4 rounded-xl">Tải File Sao Lưu</button></div><div className="bg-white p-8 rounded-3xl border shadow-sm text-center"><input type="file" accept=".json" onChange={handleImport} className="hidden" id="backup" ref={fileInputRef}/><label htmlFor="backup" className="bg-emerald-600 text-white font-bold w-full py-4 rounded-xl cursor-pointer block">Nhập File Phục Hồi</label></div></div></div>
  );
}

// ==========================================
// STUDENT DASHBOARD & EXAM TAKER
// ==========================================
function StudentDashboard({ currentUser, exams, submissions, onTakeExam }) {
  const grade = currentUser?.classId ? currentUser.classId.charAt(0) : null;
  const subIds = submissions.map(s => s.examId);
  const available = exams.filter(e => !subIds.includes(e.id) && (!grade || (e.targetGrades||['3','4','5']).includes(grade)));
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-2xl font-black mb-6">Đề thi chờ làm</h2>
      <div className="grid grid-cols-2 gap-6 mb-12">
        {available.map(e => <div key={e.id} className="bg-white p-6 rounded-3xl border shadow-sm"><h3 className="font-bold text-xl mb-4">{e.title}</h3><button onClick={()=>onTakeExam(e)} className="bg-indigo-50 text-indigo-700 w-full py-3 rounded-xl font-bold">Vào thi ngay</button></div>)}
      </div>
      <h2 className="text-2xl font-black mb-6">Kết quả bài thi</h2>
      <div className="bg-white rounded-3xl border shadow-sm"><table className="w-full text-left"><thead><tr className="bg-slate-50 border-b"><th className="p-4">Đề thi</th><th className="p-4">Tổng điểm</th><th className="p-4">Hạnh kiểm</th></tr></thead><tbody>{submissions.map(s => <tr key={s.id} className="border-b"><td className="p-4 font-bold">{exams.find(e=>e.id===s.examId)?.title}</td><td className="p-4 font-black text-indigo-600">{s.totalScore}</td><td className="p-4 font-black">{s.totalScore>=9?'T':s.totalScore>=6?'H':'C'}</td></tr>)}</tbody></table></div>
    </div>
  );
}

function ExamTaker({ exam, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(exam.duration * 60);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [shuffledQuestions, setShuffledQuestions] = useState([]);

  const totalQs = exam.questions.length;

  const checkIsAnswered = (qId) => {
    const q = exam.questions.find(x => x.id === qId);
    if (!q) return false;
    if (q.type === 'fill_blank') {
      return answers[qId] && Object.keys(answers[qId]).length > 0 && Object.values(answers[qId]).some(v => v.trim() !== '');
    }
    if (q.type === 'matching') {
      return answers[qId] && Object.keys(answers[qId]).length > 0;
    }
    return answers[qId] !== undefined && answers[qId] !== '';
  };

  const answeredCount = exam.questions.filter(q => checkIsAnswered(q.id)).length;
  const progressPercent = totalQs > 0 ? (answeredCount / totalQs) * 100 : 0;

  useEffect(() => {
    const shuffled = [...exam.questions].sort(() => Math.random() - 0.5);
    setShuffledQuestions(shuffled);

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimeUp(true);
          setTimeout(() => onSubmit(answers), 2500);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const setAnswer = (qId, value) => setAnswers(prev => ({ ...prev, [qId]: value }));
  const setMatchingAnswer = (qId, leftKey, rightValue) => {
    const current = answers[qId] || {};
    setAnswers(prev => ({ ...prev, [qId]: { ...current, [leftKey]: rightValue } }));
  };
  const setFillBlankAnswer = (qId, index, value) => {
    const current = answers[qId] || {};
    setAnswers(prev => ({ ...prev, [qId]: { ...current, [index]: value } }));
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="h-1.5 w-full bg-slate-100">
          <div className="h-full bg-emerald-500 transition-all duration-500 ease-out" style={{ width: `${progressPercent}%` }}></div>
        </div>
        <div className="px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-800 truncate max-w-[600px]">{exam.title}</h2>
            <div className="text-sm font-bold text-slate-400 mt-1">Đã làm: <span className={answeredCount === totalQs ? 'text-emerald-500' : 'text-indigo-500'}>{answeredCount}</span> / {totalQs} câu</div>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className={`flex items-center justify-center gap-2 font-mono text-2xl font-black px-5 py-2.5 rounded-xl border-2 transition-colors ${timeLeft < 300 ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
              <Clock className="w-6 h-6" /> {formatTime(timeLeft)}
            </div>
            <button onClick={() => setShowConfirm(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition-all hover:-translate-y-0.5 whitespace-nowrap">
              Nộp Bài
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6 pb-32">
          
          {/* Thanh Điều hướng Câu hỏi */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
             <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><BookOpen className="w-5 h-5 text-indigo-500"/> Danh sách câu hỏi:</h3>
             <div className="flex flex-wrap gap-2">
                {shuffledQuestions.map((q, idx) => {
                   const isAnswered = checkIsAnswered(q.id);
                   return (
                     <button 
                       key={q.id} 
                       onClick={() => setCurrentIdx(idx)}
                       className={`w-10 h-10 rounded-xl font-black transition-all ${currentIdx === idx ? 'ring-4 ring-indigo-300 bg-indigo-600 text-white scale-110' : (isAnswered ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200')}`}
                     >
                       {idx + 1}
                     </button>
                   )
                })}
             </div>
             <div className="flex gap-4 mt-4 text-xs font-medium text-slate-500">
               <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-indigo-600"></div> Đang làm</span>
               <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-400"></div> Đã trả lời</span>
               <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-slate-200"></div> Chưa làm</span>
             </div>
          </div>

          {/* Render Câu hỏi hiện tại */}
          {shuffledQuestions.length > 0 && (() => {
            const q = shuffledQuestions[currentIdx];
            return (
              <div key={q.id} className="bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-slate-200 relative animate-in fade-in slide-in-from-right-4">
                <div className="flex gap-5 mb-8">
                  <span className="bg-indigo-50 text-indigo-700 w-12 h-12 flex items-center justify-center rounded-2xl font-black text-xl shrink-0 border border-indigo-100">
                    {currentIdx + 1}
                  </span>
                  {q.type !== 'fill_blank' && <p className="text-lg md:text-xl font-bold text-slate-800 pt-1.5 leading-relaxed">{q.text}</p>}
                  {q.type === 'fill_blank' && (
                    <div className="pt-1.5 leading-relaxed text-lg md:text-xl font-bold text-slate-800 flex-1">
                      {q.text.split(/\[.*?\]/).map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <input type="text" className="mx-2 px-3 py-1.5 bg-indigo-50 border-b-2 border-indigo-300 focus:border-indigo-600 outline-none w-32 text-center text-indigo-900 font-bold" placeholder="..." value={(answers[q.id] && answers[q.id][i]) || ''} onChange={(e) => setFillBlankAnswer(q.id, i, e.target.value)} />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pl-[68px]">
                  {q.type === 'mcq' && q.options.map((opt, oIdx) => (
                    <label key={oIdx} className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all mb-3 ${answers[q.id] === String(oIdx) ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'}`}>
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${answers[q.id] === String(oIdx) ? 'border-indigo-500' : 'border-slate-300'}`}>
                        {answers[q.id] === String(oIdx) && <div className="w-3 h-3 bg-indigo-500 rounded-full" />}
                      </div>
                      <input type="radio" value={oIdx} checked={answers[q.id] === String(oIdx)} onChange={(e) => setAnswer(q.id, e.target.value)} className="hidden" />
                      <span className={`font-bold text-lg ${answers[q.id] === String(oIdx) ? 'text-indigo-900' : 'text-slate-700'}`}>{opt}</span>
                    </label>
                  ))}

                  {q.type === 'tf' && (
                    <div className="flex gap-4">
                      <label className={`flex-1 flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 cursor-pointer transition-all ${answers[q.id] === 'true' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'}`}>
                        <input type="radio" value="true" checked={answers[q.id] === 'true'} onChange={(e) => setAnswer(q.id, e.target.value)} className="hidden" />
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center mb-2 ${answers[q.id] === 'true' ? 'border-indigo-500' : 'border-slate-300'}`}>
                          {answers[q.id] === 'true' && <div className="w-4 h-4 bg-indigo-500 rounded-full" />}
                        </div>
                        <span className={`font-black text-xl ${answers[q.id] === 'true' ? 'text-indigo-700' : 'text-slate-600'}`}>ĐÚNG</span>
                      </label>
                      <label className={`flex-1 flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 cursor-pointer transition-all ${answers[q.id] === 'false' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'}`}>
                        <input type="radio" value="false" checked={answers[q.id] === 'false'} onChange={(e) => setAnswer(q.id, e.target.value)} className="hidden" />
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center mb-2 ${answers[q.id] === 'false' ? 'border-indigo-500' : 'border-slate-300'}`}>
                          {answers[q.id] === 'false' && <div className="w-4 h-4 bg-indigo-500 rounded-full" />}
                        </div>
                        <span className={`font-black text-xl ${answers[q.id] === 'false' ? 'text-indigo-700' : 'text-slate-600'}`}>SAI</span>
                      </label>
                    </div>
                  )}

                  {q.type === 'matching' && (
                    <div className="space-y-4 bg-slate-50 p-6 md:p-8 rounded-3xl border border-slate-200">
                      <p className="text-sm font-bold text-slate-500 uppercase">Chọn đáp án tương ứng:</p>
                      {q.pairs.map((pair, pIndex) => (
                        <div key={pIndex} className="flex flex-col md:flex-row gap-4 md:items-center">
                          <div className="md:w-1/2 p-4 bg-white border border-slate-200 rounded-xl font-bold text-lg text-slate-800 text-center md:text-left">{pair.left}</div>
                          <div className="hidden md:flex text-slate-300 font-black">→</div>
                          <div className="md:w-1/2">
                            <select className={`w-full p-4 bg-white border-2 rounded-xl font-bold text-lg outline-none cursor-pointer ${answers[q.id] && answers[q.id][pair.left] ? 'border-indigo-400 text-indigo-800' : 'border-slate-200 text-slate-500'}`} value={(answers[q.id] && answers[q.id][pair.left]) || ''} onChange={(e) => setMatchingAnswer(q.id, pair.left, e.target.value)}>
                              <option value="" disabled>-- Chọn đáp án --</option>
                              {q.pairs.map(p => p.right).sort().map((rOpt, rIdx) => <option key={rIdx} value={rOpt}>{rOpt}</option>)}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {q.type === 'essay' && (
                    <textarea className="w-full p-6 border-2 border-slate-200 rounded-2xl focus:border-indigo-400 outline-none min-h-[250px] text-lg font-medium text-slate-800 bg-slate-50 focus:bg-white resize-y" placeholder="Nhập câu trả lời của bạn tại đây..." value={answers[q.id] || ''} onChange={(e) => setAnswer(q.id, e.target.value)}></textarea>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="flex justify-between items-center bg-white p-4 md:p-6 rounded-3xl shadow-sm border border-slate-200">
            <button onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))} disabled={currentIdx === 0} className="px-5 py-3 rounded-xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 flex gap-2"><ChevronLeft className="w-5 h-5"/> Câu trước</button>
            <button onClick={() => setCurrentIdx((currentIdx + 1) % totalQs)} className="px-5 py-3 rounded-xl font-bold bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100">Bỏ qua / Xem lại sau</button>
            <button onClick={() => setCurrentIdx(Math.min(totalQs - 1, currentIdx + 1))} disabled={currentIdx === totalQs - 1} className="px-5 py-3 rounded-xl font-bold bg-indigo-100 text-indigo-700 hover:bg-indigo-200 flex gap-2 disabled:opacity-50">Câu tiếp <ChevronRight className="w-5 h-5"/></button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent pointer-events-none z-20 flex justify-center">
         <button onClick={() => setShowConfirm(true)} className="pointer-events-auto bg-slate-800 hover:bg-slate-900 text-white px-12 py-4 rounded-full font-black text-xl shadow-2xl transition-all hover:-translate-y-1 flex items-center gap-3">
           Hoàn thành bài thi <CheckCircle className="w-6 h-6" />
         </button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
            <h3 className="text-2xl font-black text-slate-800 mb-4 text-center">Xác nhận nộp bài</h3>
            <p className="text-slate-600 font-medium mb-8 text-center">Bạn có chắc chắn muốn nộp bài lúc này? Bạn sẽ không thể sửa lại sau khi nộp.</p>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setShowConfirm(false)} className="px-6 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 w-full">Xem lại bài</button>
              <button onClick={() => { setShowConfirm(false); onSubmit(answers); }} className="px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 w-full">Đồng ý nộp</button>
            </div>
          </div>
        </div>
      )}

      {isTimeUp && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-10 max-w-md w-full text-center">
            <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6"><Clock className="w-10 h-10" /></div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">Đã hết giờ làm bài!</h3>
            <p className="text-slate-600 font-medium">Hệ thống đang tự động nộp bài của bạn...</p>
          </div>
        </div>
      )}
    </div>
  );
}