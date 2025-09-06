import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'
import { useSocket } from '../../context/SocketContext'
import { useNavigate } from 'react-router-dom'
import { 
  UserGroupIcon, 
  BellIcon, 
  DocumentTextIcon,
  ChartBarIcon,
  PlusIcon,
  ShieldCheckIcon,
  CogIcon
} from '@heroicons/react/24/outline'

const DashboardPage = () => {
  const { user, isAdmin } = useAuth()
  const { unreadCount } = useNotifications()
  const { isConnected } = useSocket()
  const navigate = useNavigate()

  const stats = [
    {
      name: 'Total Candidates',
      value: '0',
      icon: UserGroupIcon,
      color: 'bg-blue-500'
    },
    {
      name: 'Unread Notifications',
      value: (unreadCount ?? 0).toString(),
      icon: BellIcon,
      color: 'bg-red-500'
    },
    {
      name: 'Total Notes',
      value: '0',
      icon: DocumentTextIcon,
      color: 'bg-green-500'
    },
    {
      name: 'Active Users',
      value: isConnected ? '1' : '0',
      icon: ChartBarIcon,
      color: 'bg-purple-500'
    }
  ]

  const adminActions = [
    {
      title: 'Create New Candidate',
      description: 'Add a comprehensive candidate profile with all details including skills, experience, and references.',
      icon: PlusIcon,
      color: 'bg-indigo-50 text-indigo-700',
      action: () => navigate('/candidates/create'),
      featured: true
    },
    {
      title: 'Manage Users',
      description: 'Add, edit, or manage user accounts and permissions in the system.',
      icon: UserGroupIcon,
      color: 'bg-blue-50 text-blue-700',
      action: () => navigate('/users'),
      featured: false
    },
    {
      title: 'System Settings',
      description: 'Configure system-wide settings, roles, and recruitment workflows.',
      icon: CogIcon,
      color: 'bg-gray-50 text-gray-700',
      action: () => navigate('/settings'),
      featured: false
    }
  ]

  const regularActions = [
    {
      title: 'View Candidates',
      description: 'Browse through assigned candidates and track their progress.',
      icon: UserGroupIcon,
      color: 'bg-indigo-50 text-indigo-700',
      action: () => navigate('/candidates'),
      featured: true
    },
    {
      title: 'View All Notes',
      description: 'Browse through all notes and comments across candidates.',
      icon: DocumentTextIcon,
      color: 'bg-green-50 text-green-700',
      action: () => navigate('/notes'),
      featured: false
    },
    {
      title: 'Check Notifications',
      description: 'Review your latest notifications and mentions.',
      icon: BellIcon,
      color: 'bg-yellow-50 text-yellow-700',
      action: () => navigate('/notifications'),
      featured: false
    }
  ]

  const quickActions = isAdmin() ? adminActions : regularActions

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-600">
              Welcome back, {user?.name}! Here's what's happening with your candidates.
            </p>
          </div>
          {isAdmin() && (
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <ShieldCheckIcon className="w-4 h-4 mr-1" />
                Admin Access
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Admin Notice */}
      {isAdmin() && (
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg p-6 mb-8">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <ShieldCheckIcon className="h-6 w-6 text-indigo-600" />
            </div>
            <div className="ml-3">
              <h3 className="text-lg font-medium text-indigo-900 mb-2">
                Admin Dashboard
              </h3>
              <div className="text-indigo-800 space-y-1">
                <p>• <strong>Create Candidates:</strong> Use the comprehensive form to add new candidates with detailed information</p>
                <p>• <strong>Manage System:</strong> Access user management, settings, and system-wide configurations</p>
                <p>• <strong>Full Access:</strong> View all candidates, notes, and system activities across the platform</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => navigate('/candidates/create')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Create New Candidate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className={`${stat.color} p-3 rounded-md`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {stat.name}
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stat.value}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg p-6 mb-8">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {isAdmin() ? 'Admin Actions' : 'Quick Actions'}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={action.action}
              className={`relative group bg-white p-6 focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 rounded-lg border border-gray-300 hover:border-gray-400 transition-all duration-200 ${
                action.featured ? 'ring-2 ring-indigo-200 border-indigo-300' : ''
              }`}
            >
              <div>
                <span className={`rounded-lg inline-flex p-3 ${action.color} ring-4 ring-white`}>
                  <action.icon className="h-6 w-6" />
                </span>
                {action.featured && (
                  <span className="absolute top-2 right-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                    Featured
                  </span>
                )}
              </div>
              <div className="mt-4">
                <h3 className="text-lg font-medium">
                  <span className="absolute inset-0" />
                  {action.title}
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  {action.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
        </div>
        <div className="px-6 py-4">
          <div className="text-center py-12">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No recent activity</h3>
            <p className="mt-1 text-sm text-gray-500">
              {isAdmin() 
                ? 'Get started by creating your first candidate or managing system settings.'
                : 'Get started by viewing your assigned candidates or adding a note.'
              }
            </p>
            {isAdmin() && (
              <div className="mt-4">
                <button
                  onClick={() => navigate('/candidates/create')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Create First Candidate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
