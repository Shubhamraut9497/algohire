import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import AdminCandidateForm from '../../components/candidates/AdminCandidateForm'
import useCandidates from '../../hooks/useCandidates'
import toast from 'react-hot-toast'

const CreateCandidatePage = () => {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const { createCandidate } = useCandidates()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect if not admin
  if (!isAdmin()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-6">
            Admin privileges are required to create candidates.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const handleCreateCandidate = async (candidateData) => {
    setIsSubmitting(true)
    try {
      const result = await createCandidate(candidateData)
      
      if (result.success) {
        toast.success('Candidate created successfully!')
        navigate('/candidates')
      } else {
        toast.error(result.error || 'Failed to create candidate')
      }
    } catch (error) {
      console.error('Error creating candidate:', error)
      const errorMessage = error.response?.data?.message || 'Failed to create candidate'
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    navigate('/candidates')
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="hover:text-indigo-600"
            >
              Dashboard
            </button>
            <span>›</span>
            <button
              onClick={() => navigate('/candidates')}
              className="hover:text-indigo-600"
            >
              Candidates
            </button>
            <span>›</span>
            <span className="text-gray-900">Create New Candidate</span>
          </nav>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Create New Candidate</h1>
              <p className="mt-2 text-gray-600">
                Add a new candidate to the recruitment system with comprehensive information.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Admin Access
              </span>
            </div>
          </div>
        </div>

        {/* Admin Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-lg font-medium text-blue-900 mb-2">
                Admin Candidate Creation Guide
              </h3>
              <div className="text-blue-800 space-y-1">
                <p>• <strong>Required fields:</strong> Name, Email, and Position are mandatory</p>
                <p>• <strong>Skills:</strong> Add skills with proficiency levels and experience years</p>
                <p>• <strong>Location:</strong> Include current location and remote work preferences</p>
                <p>• <strong>Salary:</strong> Add both current and expected salary information</p>
                <p>• <strong>Status:</strong> Set initial recruitment status and priority level</p>
                <p>• <strong>References:</strong> Include professional references when available</p>
                <p>• <strong>Notes:</strong> Add any relevant recruiter notes or observations</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Admin Form */}
        <AdminCandidateForm
          onSubmit={handleCreateCandidate}
          onCancel={handleCancel}
          isSubmitting={isSubmitting}
          submitText="Create Candidate"
        />

        {/* Footer Help */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Need help? Contact the system administrator or refer to the 
            <button className="ml-1 text-indigo-600 hover:text-indigo-500">
              admin documentation
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default CreateCandidatePage
