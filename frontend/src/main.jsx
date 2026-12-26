import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import {
  BookOpen, ClipboardList, LayoutDashboard, LogOut, Plus, Users,
  CheckCircle, Menu, X, ShieldCheck, ArrowRight, FileText, GraduationCap,
  Clock, BarChart3, Settings, Send, Eye
} from 'lucide-react';
import './style.css';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('qn_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const emptyQuestion = () => ({ questionText: '', marks: 1, options: [
  { optionText: '', isCorrect: true }, { optionText: '', isCorrect: false },
  { optionText: '', isCorrect: false }, { optionText: '', isCorrect: false }
] });

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qn_user') || 'null'); } catch { return null; }
  });
  const [view, setView] = useState('Overview');
  const [data, setData] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [mobile, setMobile] = useState(false);
  const [login, setLogin] = useState(true);
  const [form, setForm] = useState({ email: 'student@quiznest.com', password: 'QuizNest@123', fullName: '' });
  const [modal, setModal] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [courseForm, setCourseForm] = useState({ title: '', code: '', description: '' });
  const [quizForm, setQuizForm] = useState({ title: '', durationMinutes: 15, startTime: '', endTime: '', questions: [emptyQuestion()] });
  const [assignmentForm, setAssignmentForm] = useState({ title: '', description: '', dueDate: '', maxMarks: 10 });
  const [selectedCourse, setSelectedCourse] = useState('');
  const [courseOptions, setCourseOptions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const role = user?.role;

  const flash = message => { setNotice(message); setTimeout(() => setNotice(''), 3500); };
  const load = async (target = view) => {
    if (!user) return;
    setBusy(true);
    try {
      const paths = {
        Users: '/users', Courses: '/courses', 'Available Courses': '/courses', 'My Courses': '/enrolments/mine',
        Quizzes: '/quizzes', Assignments: '/assignments', 'My Results': '/results/mine'
      };
      const response = await api.get(paths[target] || '/courses');
      setData(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      flash(error.response?.data?.message || 'Unable to load data');
    } finally { setBusy(false); }
  };
  useEffect(() => {
    if (!['Quiz Results', 'Submissions', 'Take Quiz'].includes(view)) load();
  }, [user, view]);
  useEffect(() => {
    if (user && (modal === 'quiz' || modal === 'assignment')) {
      api.get('/courses').then(response => setCourseOptions(response.data || [])).catch(() => setCourseOptions([]));
      setSelectedCourse('');
    }
  }, [modal, user]);

  async function authenticate(event) {
    event.preventDefault();
    try {
      const response = await api.post(login ? '/auth/login' : '/auth/register', form);
      if (login) {
        localStorage.setItem('qn_token', response.data.token);
        localStorage.setItem('qn_user', JSON.stringify(response.data.user));
        setUser(response.data.user);
        setView('Overview');
        flash('Welcome to QuizNest!');
      } else {
        setLogin(true);
        setForm({ ...form, password: '' });
        flash('Student account created. Please sign in.');
      }
    } catch (error) { flash(error.response?.data?.message || 'Authentication failed'); }
  }
  function logout() {
    localStorage.removeItem('qn_token'); localStorage.removeItem('qn_user');
    setUser(null); setData([]); setView('Overview');
  }
  async function createCourse(event) {
    event.preventDefault();
    try {
      await api.post('/courses', courseForm);
      setModal(''); setCourseForm({ title: '', code: '', description: '' });
      await load('Courses'); flash('Course created successfully');
    } catch (error) { flash(error.response?.data?.message || 'Could not create course'); }
  }
  async function enrol(id) {
    try { await api.post(`/courses/${id}/enrol`); flash('You are enrolled!'); setView('My Courses'); }
    catch (error) { flash(error.response?.data?.message || 'Could not enrol'); }
  }
  async function createQuiz(event) {
    event.preventDefault();
    try {
      const courses = await api.get('/courses');
      const courseId = Number(selectedCourse || courses.data[0]?.id);
      if (!courseId) return flash('Create a course first.');
      const payload = {
        ...quizForm,
        durationMinutes: Number(quizForm.durationMinutes),
        questions: quizForm.questions.map(question => ({
          questionText: question.questionText,
          type: 'MCQ', marks: Number(question.marks), options: question.options
        }))
      };
      await api.post(`/courses/${courseId}/quizzes`, payload);
      setModal(''); setView('Quizzes');
      setQuizForm({ title: '', durationMinutes: 15, startTime: '', endTime: '', questions: [emptyQuestion()] });
      flash('Quiz created successfully');
    } catch (error) { flash(error.response?.data?.message || 'Could not create quiz'); }
  }
  async function startQuiz(id) {
    try {
      const response = await api.post(`/quizzes/${id}/attempts`);
      setQuiz(response.data); setAnswers({}); setView('Take Quiz');
    } catch (error) { flash(error.response?.data?.message || 'Could not start quiz'); }
  }
  async function submitQuiz() {
    try {
      const response = await api.post(`/attempts/${quiz.attempt.id}/submit`, {
        answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId: Number(questionId), optionId: Number(optionId) }))
      });
      setQuiz(null); setView('My Results');
      flash(`Quiz submitted! Score: ${response.data.score}/${response.data.totalMarks}`);
    } catch (error) { flash(error.response?.data?.message || 'Could not submit quiz'); }
  }
  async function createAssignment(event) {
    event.preventDefault();
    try {
      const courses = await api.get('/courses');
      const courseId = Number(selectedCourse || courses.data[0]?.id);
      if (!courseId) return flash('Create a course first.');
      await api.post(`/courses/${courseId}/assignments`, { ...assignmentForm, maxMarks: Number(assignmentForm.maxMarks) });
      setModal(''); setView('Assignments');
      setAssignmentForm({ title: '', description: '', dueDate: '', maxMarks: 10 });
      flash('Assignment published');
    } catch (error) { flash(error.response?.data?.message || 'Could not publish assignment'); }
  }
  async function submitAssignment(event) {
    event.preventDefault();
    try {
      await api.post(`/assignments/${selectedAssignment.id}/submit`, { content: submissionText });
      setModal(''); setSubmissionText(''); flash('Assignment submitted successfully');
    } catch (error) { flash(error.response?.data?.message || 'Could not submit assignment'); }
  }
  async function showQuizResults(item) {
    try {
      const response = await api.get(`/quizzes/${item.id}/attempts`);
      setSelectedQuiz(response.data.quiz);
      setData(response.data.attempts || []);
      setView('Quiz Results');
    } catch (error) { flash(error.response?.data?.message || 'Could not load quiz results'); }
  }
  async function showSubmissions(item) {
    try {
      const response = await api.get(`/assignments/${item.id}/submissions`);
      setSelectedAssignment(item);
      setData(Array.isArray(response.data) ? response.data : response.data.submissions || []);
      setView('Submissions');
    } catch (error) { flash(error.response?.data?.message || 'Could not load submissions'); }
  }
  async function gradeSubmission(item) {
    const marks = window.prompt(`Enter marks (maximum ${selectedAssignment.maxMarks}):`, item.marksObtained ?? '');
    if (marks === null) return;
    const feedback = window.prompt('Enter feedback (optional):', item.feedback || '') ?? '';
    try {
      await api.patch(`/submissions/${item.id}/grade`, { marksObtained: Number(marks), feedback });
      await showSubmissions(selectedAssignment); flash('Submission graded');
    } catch (error) { flash(error.response?.data?.message || 'Could not grade submission'); }
  }
  async function updateUser(item, patch) {
    try { await api.patch(`/users/${item.id}`, patch); await load('Users'); flash('User updated'); }
    catch (error) { flash(error.response?.data?.message || 'Could not update user'); }
  }

  const nav = [
    { name: 'Overview', icon: LayoutDashboard },
    ...(role === 'STUDENT'
      ? [{ name: 'Available Courses', icon: BookOpen }, { name: 'My Courses', icon: GraduationCap }]
      : [{ name: 'Courses', icon: BookOpen }]),
    { name: 'Quizzes', icon: ClipboardList },
    { name: 'Assignments', icon: FileText },
    ...(role === 'STUDENT' ? [{ name: 'My Results', icon: CheckCircle }] : []),
    ...(role === 'ADMIN' ? [{ name: 'Users', icon: Users }] : [])
  ];

  if (!user) return <div className="auth-wrap">
    <div className="auth-art"><div className="brand big"><span className="brand-icon"><GraduationCap /></span> QuizNest</div><div className="art-copy"><span className="eyebrow">YOUR CLASSROOM, REIMAGINED</span><h1>Make learning<br /><em>count.</em></h1><p>One simple space for quizzes, assignments and progress.</p><div className="art-stats"><div><b>Learn</b><small>At your pace</small></div><div><b>Attempt</b><small>With confidence</small></div><div><b>Achieve</b><small>Every day</small></div></div></div><div className="art-foot">A smarter way to learn together.</div></div>
    <div className="auth-panel"><form className="auth-card" onSubmit={authenticate}><span className="eyebrow">{login ? 'WELCOME BACK' : 'GET STARTED'}</span><h2>{login ? 'Sign in to QuizNest' : 'Create your account'}</h2><p className="muted">{login ? 'Continue where your learning left off.' : 'New accounts are registered as Students.'}</p>
      {!login && <label>Full name<input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Your full name" /></label>}
      <label>Email address<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      <button className="primary full">{login ? 'Sign in' : 'Create student account'} <ArrowRight size={17} /></button>
      <p className="switch">{login ? 'New to QuizNest?' : 'Already have an account?'} <button type="button" onClick={() => setLogin(!login)}>{login ? 'Create account' : 'Sign in'}</button></p>
      <div className="demo-box"><ShieldCheck size={17} /><span><b>Demo accounts (password: QuizNest@123)</b><br />Admin: admin@quiznest.com<br />Teacher: teacher@quiznest.com<br />Student: student@quiznest.com</span></div>
    </form></div>{notice && <div className="toast">{notice}</div>}
  </div>;

  const titleOf = item => item.title || item.course?.title || item.quiz?.title || item.fullName || 'Untitled';
  const quickItems = [
    { name: role === 'STUDENT' ? 'Available Courses' : 'Courses', desc: role === 'STUDENT' ? 'Browse and choose courses' : 'Manage learning spaces', icon: BookOpen, color: 'lavender' },
    ...(role === 'STUDENT' ? [{ name: 'My Courses', desc: 'Your enrolled courses', icon: GraduationCap, color: 'blue' }] : []),
    { name: 'Quizzes', desc: role === 'STUDENT' ? 'Attempt available quizzes' : 'Create and manage quizzes', icon: ClipboardList, color: 'peach' },
    { name: 'Assignments', desc: role === 'STUDENT' ? 'Submit your coursework' : 'Publish and review work', icon: FileText, color: 'mint' },
    ...(role === 'STUDENT' ? [{ name: 'My Results', desc: 'Review your progress', icon: CheckCircle, color: 'blue' }] : []),
    ...(role === 'ADMIN' ? [{ name: 'Users', desc: 'Manage roles and accounts', icon: Users, color: 'blue' }] : [])
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobile ? 'open' : ''}`}><div className="brand"><span className="brand-icon"><GraduationCap /></span> QuizNest</div>
      <div className="workspace"><div className="avatar">{user.fullName?.[0]}</div><div><b>{user.fullName}</b><small>{role?.toLowerCase()}</small></div></div>
      <span className="nav-label">WORKSPACE</span><nav>{nav.map(item => <button key={item.name} className={view === item.name ? 'active' : ''} onClick={() => { setView(item.name); setMobile(false); }}><item.icon size={18} />{item.name}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><ShieldCheck size={18} /></div><b>{role} workspace</b><p>{role === 'ADMIN' ? 'Manage users and platform access.' : role === 'TEACHER' ? 'Manage courses, quizzes and assignments.' : 'Learn, attempt quizzes and track results.'}</p></div><button className="logout" onClick={logout}><LogOut size={17} /> Sign out</button></div>
    </aside>
    <main className="main"><header className="topbar"><button className="mobile-menu" onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <Menu />}</button><div><span className="breadcrumb">Workspace /</span> <b>{view}</b></div><div className="top-right"><span className="date-label">{role} PORTAL</span><div className="avatar small">{user.fullName?.[0]}</div></div></header>
      <section className="content"><div className="welcome-row"><div><span className="eyebrow">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1>{view === 'Overview' ? `Good to see you, ${user.fullName?.split(' ')[0]}.` : view}</h1><p className="muted">{view === 'Overview' ? `Your ${role?.toLowerCase()} workspace is ready.` : `Manage and explore ${view.toLowerCase()}.`}</p></div>
        {role !== 'STUDENT' && view === 'Courses' && <button className="primary" onClick={() => setModal('course')}><Plus size={17} /> New course</button>}
        {role !== 'STUDENT' && view === 'Quizzes' && <button className="primary" onClick={() => setModal('quiz')}><Plus size={17} /> New quiz</button>}
        {role !== 'STUDENT' && view === 'Assignments' && <button className="primary" onClick={() => setModal('assignment')}><Plus size={17} /> New assignment</button>}
      </div>

      {view === 'Overview' && <><div className="hero-card"><div><span className="eyebrow light">THE QUIZNEST EXPERIENCE</span><h2>{role === 'ADMIN' ? <>Manage smarter.<br />Learn together.</> : role === 'TEACHER' ? <>Teach better.<br />Track progress.</> : <>Small steps.<br />Big achievements.</>}</h2><p>{role === 'ADMIN' ? 'Manage users, roles and learning activity.' : role === 'TEACHER' ? 'Build courses, publish assessments and review results.' : 'Stay curious, keep practicing and make every attempt count.'}</p><button className="white-btn" onClick={() => setView(role === 'STUDENT' ? 'Quizzes' : 'Courses')}>Open workspace <ArrowRight size={16} /></button></div><div className="hero-graphic"><div className="circle c1" /><div className="circle c2" /><div className="floating-card"><CheckCircle size={23} /><b>QuizNest workspace</b><small>Everything in one place</small></div><div className="float-book"><BookOpen size={32} /></div></div></div>
        <div className="section-heading"><div><h3>Your workspace</h3><p className="muted">Quick access to your role-based tools.</p></div></div><div className="quick-grid">{quickItems.map(item => <button key={item.name} className="quick-card" onClick={() => setView(item.name)}><span className={`quick-icon ${item.color}`}><item.icon size={21} /></span><b>{item.name}</b><small>{item.desc}</small><ArrowRight className="quick-arrow" size={17} /></button>)}</div>
      </>}

      {view === 'Take Quiz' && quiz && <div className="panel"><div className="panel-head"><div><h3>{quiz.quiz.title}</h3><p className="muted">Choose one answer for each question.</p></div><span className="pill"><Clock size={14} /> {quiz.quiz.durationMinutes} minutes</span></div>{quiz.quiz.questions.map((question, index) => <div className="question" key={question.id}><b>{index + 1}. {question.questionText}</b><small>{question.marks} marks</small><div className="option-list">{question.options.map(option => <label className="option" key={option.id}><input type="radio" name={`q${question.id}`} checked={Number(answers[question.id]) === option.id} onChange={() => setAnswers({ ...answers, [question.id]: option.id })} />{option.optionText}</label>)}</div></div>)}<button className="primary" onClick={submitQuiz}>Submit quiz <ArrowRight size={16} /></button></div>}

      {view === 'Quiz Results' && <div className="panel"><div className="panel-head"><div><h3>{selectedQuiz?.title || 'Quiz results'}</h3><p className="muted">Student attempts and scores</p></div></div>{data.length ? data.map(attempt => <div className="data-row" key={attempt.id}><div className="row-icon"><BarChart3 size={19} /></div><div className="row-main"><b>{attempt.student?.fullName || 'Student'}</b><small>{attempt.student?.email}</small></div><div className="row-meta"><span className="score">{attempt.score ?? 0} / {selectedQuiz?.totalMarks ?? 0}</span></div></div>) : <div className="empty"><b>No submitted attempts yet</b></div>}</div>}

      {view === 'Submissions' && <div className="panel"><div className="panel-head"><div><h3>{selectedAssignment?.title || 'Assignment submissions'}</h3><p className="muted">Review and grade student work</p></div></div>{data.length ? data.map(item => <div className="data-row" key={item.id}><div className="row-icon"><FileText size={19} /></div><div className="row-main"><b>{item.student?.fullName || 'Student'}</b><small>{item.content}</small></div><div className="row-meta">{item.marksObtained !== null && item.marksObtained !== undefined ? <span className="score">{item.marksObtained}/{selectedAssignment?.maxMarks}</span> : <span className="pill">Not graded</span>}</div><div className="row-actions"><button className="outline-btn" onClick={() => gradeSubmission(item)}>Grade</button></div></div>) : <div className="empty"><b>No submissions yet</b></div>}</div>}

      {view !== 'Overview' && view !== 'Take Quiz' && view !== 'Quiz Results' && view !== 'Submissions' && <div className="panel"><div className="panel-head"><div><h3>{view}</h3><p className="muted">{data.length} item{data.length === 1 ? '' : 's'} found</p></div>{busy && <span className="muted">Loading…</span>}</div>
        {!data.length && !busy ? <div className="empty"><div className="empty-icon"><BookOpen /></div><b>Nothing here just yet</b><p>New items will appear here when available.</p></div> :
        view === 'Available Courses' ? <div className="course-card-grid">{data.map((item, index) => (
          <article className="course-tile" key={item.id}>
            <div className={`course-tile-art art-${index % 4}`}><span className="course-tile-icon"><BookOpen size={24} /></span><span className="course-tile-tag">COURSE</span></div>
            <div className="course-tile-body">
              <span className="course-code">{item.code || 'QUIZNEST COURSE'}</span>
              <h3>{titleOf(item)}</h3>
              <p>{item.description || 'Explore course materials, quizzes and assignments in your learning workspace.'}</p>
              <div className="course-tile-footer"><span><GraduationCap size={15}/> Learn at your pace</span><button className="course-enrol-btn" onClick={() => enrol(item.id)}>Enrol <ArrowRight size={15}/></button></div>
            </div>
          </article>
        ))}</div> :
        <div className="data-list">{data.map(item => {
          const course = item.course || item;
          const title = titleOf(item);
          return <div className="data-row" key={item.id}><div className="row-icon">{view === 'Users' ? <Users size={19} /> : view === 'Quizzes' ? <ClipboardList size={19} /> : view === 'Assignments' ? <FileText size={19} /> : <BookOpen size={19} />}</div><div className="row-main"><b>{title}</b><small>{item.code || course.code || item.email || item.course?.title || item.quiz?.course?.title || item.description || 'QuizNest learning activity'}</small></div>
            <div className="row-meta">{item.role && <span className="pill">{item.role}</span>}{item.score !== undefined && <span className="score">{item.score} marks</span>}{item.dueDate && <span className="muted">Due {new Date(item.dueDate).toLocaleDateString()}</span>}{item.startTime && <span className="muted">{new Date(item.startTime).toLocaleDateString()}</span>}</div>
            <div className="row-actions">
              {view === 'Quizzes' && role === 'STUDENT' && <button className="outline-btn" onClick={() => startQuiz(item.id)}>Start quiz</button>}
              {view === 'Quizzes' && role !== 'STUDENT' && <button className="outline-btn" onClick={() => showQuizResults(item)}>Results</button>}
              {view === 'Assignments' && role === 'STUDENT' && <button className="outline-btn" onClick={() => { setSelectedAssignment(item); setModal('submitAssignment'); }}>Submit</button>}
              {view === 'Assignments' && role !== 'STUDENT' && <button className="outline-btn" onClick={() => showSubmissions(item)}>Submissions</button>}
              {view === 'Users' && <><select className="role-select" value={item.role} onChange={e => updateUser(item, { role: e.target.value })}><option value="STUDENT">Student</option><option value="TEACHER">Teacher</option><option value="ADMIN">Admin</option></select><button className="outline-btn" onClick={() => updateUser(item, { isActive: !item.isActive })}>{item.isActive ? 'Deactivate' : 'Activate'}</button></>}
            </div>
          </div>;
        })}</div>}
      </div>}
      {view === 'Courses' && role === 'TEACHER' && <p className="below-note">Create courses first, then publish quizzes and assignments for your students.</p>}
    </section></main>

    {modal === 'course' && <div className="modal-backdrop"><form className="modal" onSubmit={createCourse}><button type="button" className="close" onClick={() => setModal('')}>×</button><span className="eyebrow">COURSE MANAGEMENT</span><h2>Create a course</h2><label>Course title<input required value={courseForm.title} onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} /></label><label>Course code<input required value={courseForm.code} onChange={e => setCourseForm({ ...courseForm, code: e.target.value })} placeholder="e.g. WEB-101" /></label><label>Description<textarea value={courseForm.description} onChange={e => setCourseForm({ ...courseForm, description: e.target.value })} /></label><button className="primary full">Create course</button></form></div>}

    {modal === 'quiz' && <div className="modal-backdrop"><form className="modal wide-modal" onSubmit={createQuiz}><button type="button" className="close" onClick={() => setModal('')}>×</button><span className="eyebrow">QUIZ MANAGEMENT</span><h2>Create a quiz</h2><label>Course<select required value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}><option value="">Use first course / choose below</option>{courseOptions.map(x => <option key={x.id} value={x.id}>{x.title} ({x.code})</option>)}</select></label><label>Quiz title<input required value={quizForm.title} onChange={e => setQuizForm({ ...quizForm, title: e.target.value })} /></label><div className="form-grid"><label>Duration (minutes)<input type="number" min="1" required value={quizForm.durationMinutes} onChange={e => setQuizForm({ ...quizForm, durationMinutes: e.target.value })} /></label><label>Start time<input type="datetime-local" required value={quizForm.startTime} onChange={e => setQuizForm({ ...quizForm, startTime: e.target.value })} /></label><label>End time<input type="datetime-local" required value={quizForm.endTime} onChange={e => setQuizForm({ ...quizForm, endTime: e.target.value })} /></label></div>
      {quizForm.questions.map((question, qi) => <div className="question-builder" key={qi}><div className="builder-title"><b>Question {qi + 1}</b>{quizForm.questions.length > 1 && <button type="button" className="text-button" onClick={() => setQuizForm({ ...quizForm, questions: quizForm.questions.filter((_, index) => index !== qi) })}>Remove</button>}</div><label>Question text<input required value={question.questionText} onChange={e => setQuizForm({ ...quizForm, questions: quizForm.questions.map((q, index) => index === qi ? { ...q, questionText: e.target.value } : q) })} /></label><label>Marks<input type="number" min="1" value={question.marks} onChange={e => setQuizForm({ ...quizForm, questions: quizForm.questions.map((q, index) => index === qi ? { ...q, marks: e.target.value } : q) })} /></label>{question.options.map((option, oi) => <label className="option-edit" key={oi}><input required placeholder={`Option ${oi + 1}`} value={option.optionText} onChange={e => setQuizForm({ ...quizForm, questions: quizForm.questions.map((q, index) => index === qi ? { ...q, options: q.options.map((o, j) => j === oi ? { ...o, optionText: e.target.value } : o) } : q) })} /><input type="radio" name={`correct-${qi}`} checked={option.isCorrect} onChange={() => setQuizForm({ ...quizForm, questions: quizForm.questions.map((q, index) => index === qi ? { ...q, options: q.options.map((o, j) => ({ ...o, isCorrect: j === oi })) } : q) })} /><small>Correct</small></label>)}</div>)}
      <button type="button" className="outline-btn" onClick={() => setQuizForm({ ...quizForm, questions: [...quizForm.questions, emptyQuestion()] })}><Plus size={15} /> Add question</button><button className="primary full">Publish quiz</button></form></div>}

    {modal === 'assignment' && <div className="modal-backdrop"><form className="modal" onSubmit={createAssignment}><button type="button" className="close" onClick={() => setModal('')}>×</button><span className="eyebrow">ASSIGNMENT MANAGEMENT</span><h2>Publish assignment</h2><label>Course<select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}><option value="">Use first course / choose below</option>{courseOptions.map(x => <option key={x.id} value={x.id}>{x.title} ({x.code})</option>)}</select></label><label>Title<input required value={assignmentForm.title} onChange={e => setAssignmentForm({ ...assignmentForm, title: e.target.value })} /></label><label>Description<textarea value={assignmentForm.description} onChange={e => setAssignmentForm({ ...assignmentForm, description: e.target.value })} /></label><label>Due date<input type="datetime-local" required value={assignmentForm.dueDate} onChange={e => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} /></label><label>Maximum marks<input type="number" min="1" required value={assignmentForm.maxMarks} onChange={e => setAssignmentForm({ ...assignmentForm, maxMarks: e.target.value })} /></label><button className="primary full">Publish assignment</button></form></div>}

    {modal === 'submitAssignment' && <div className="modal-backdrop"><form className="modal" onSubmit={submitAssignment}><button type="button" className="close" onClick={() => setModal('')}>×</button><span className="eyebrow">STUDENT SUBMISSION</span><h2>{selectedAssignment?.title}</h2><p className="muted">Due: {selectedAssignment?.dueDate ? new Date(selectedAssignment.dueDate).toLocaleString() : '—'}</p><label>Your answer<textarea required value={submissionText} onChange={e => setSubmissionText(e.target.value)} placeholder="Write your assignment response here..." /></label><button className="primary full"><Send size={16} /> Submit assignment</button></form></div>}
    {notice && <div className="toast">{notice}</div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
