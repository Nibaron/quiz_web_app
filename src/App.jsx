import { Suspense } from 'react';
import { Navigate, Routes, Route } from 'react-router-dom';

// Loaded up front: the pages most visitors open first
import HomePage from './pages/home-page';
import CategoryPage from './pages/category-page';
import LoginPage from './pages/login-page';
import RegistrationPage from './pages/registration-page';
import NotFoundPage from './pages/not-found-page';
import UnauthorizedPage from './pages/unauthrized-page';
import PrivateRoutes from './routes/private-routes';
import AdminRoutes from './routes/admin-routes';
import GuestRoutes from './routes/guest-routes';
import { LegacyAdminQuizRedirect, LegacyQuizRedirect, ShortQuizRedirect } from './routes/quiz-redirects';
import ErrorBoundary from './components/common/error-boundary';
import PageLoader from './components/common/page-loader';
import RouteChangeProgress from './components/common/route-change-progress';
import { lazyPage } from './utils/lazy-page';

// Loaded on demand (code splitting): quiz flow, profile and the whole admin area.
// lazyPage shows the top progress bar while a page's code downloads.
const QuizPage = lazyPage(() => import('./pages/quiz-page'));
const ResultPage = lazyPage(() => import('./pages/result-page'));
const LeaderBoardPage = lazyPage(() => import('./pages/leaderboard-page'));
const ProfilePage = lazyPage(() => import('./pages/profile-page'));
const Dashboard = lazyPage(() => import('./pages/admin-pages/dashboard'));
const QuizSetPage = lazyPage(() => import('./pages/admin-pages/quiz-set-page'));
const QuizSetEntryPage = lazyPage(() => import('./pages/admin-pages/quiz-set-entry-page'));
const QuizResultsPage = lazyPage(() => import('./pages/admin-pages/quiz-results-page'));
const CategoriesPage = lazyPage(() => import('./pages/admin-pages/categories-page'));
const UsersPage = lazyPage(() => import('./pages/admin-pages/users-page'));
const UserDetailPage = lazyPage(() => import('./pages/admin-pages/user-detail-page'));

function App() {

  return (
    <ErrorBoundary>
      <RouteChangeProgress />
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/**admin Route */}
        <Route element={<AdminRoutes />}>
          <Route path='/admin' element={<Navigate to='/admin/dashboard' replace />} />
          <Route element={<Dashboard />} path='/admin/dashboard' />
          <Route element={<QuizSetPage />} path='/admin/quizzes/new' />
          <Route element={<QuizSetEntryPage />} path='/admin/quizzes/:quizId' />
          <Route element={<QuizResultsPage />} path='/admin/quizzes/:quizId/results' />
          <Route element={<UsersPage />} path='/admin/users' />
          <Route element={<UserDetailPage />} path='/admin/users/:userId' />
          <Route element={<CategoriesPage />} path='/admin/categories' />

          {/** Old admin URLs kept working */}
          <Route path='/admin/quiz_set' element={<Navigate to='/admin/quizzes/new' replace />} />
          <Route path='/admin/quiz_set_entry_page' element={<LegacyAdminQuizRedirect />} />
        </Route>

        {/** user Route: a quiz lives under its category */}
        <Route element={<PrivateRoutes />}>
          <Route path='/profile' element={<ProfilePage />} />

          <Route path='/category/:slug/quiz/:quizSlug'>
            <Route index element={<QuizPage />} />
            <Route path='result' element={<ResultPage />} />
            <Route path='leaderboard' element={<LeaderBoardPage />} />
          </Route>

          {/** Short link without the category: /quiz/:quizIdOrSlug[/result|/leaderboard] */}
          <Route path='/quiz/:quizId/:view?' element={<ShortQuizRedirect />} />

          {/** Old URLs kept working */}
          <Route path='/quiz_page' element={<LegacyQuizRedirect />} />
          <Route path='/result_page' element={<LegacyQuizRedirect view='result' />} />
          <Route path='/leaderboard_page' element={<LegacyQuizRedirect view='leaderboard' />} />
        </Route>

        {/** Only for signed-out users */}
        <Route element={<GuestRoutes />}>
          <Route element={<LoginPage />} path="/login" />
          <Route element={<RegistrationPage />} path="/register" />
        </Route>

        {/** Public */}
        <Route element={<HomePage />} path="/" />
        <Route element={<CategoryPage />} path="/category/:slug" />
        <Route element={<UnauthorizedPage />} path="/unauthorized" />
        <Route element={<NotFoundPage />} path="*" />

      </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default App