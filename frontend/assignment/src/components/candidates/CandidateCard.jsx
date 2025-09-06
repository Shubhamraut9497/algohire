import { Link } from 'react-router-dom'
import { useState } from 'react'
import { formatDate } from '../../utils/formatters'
import { CANDIDATE_STATUS } from '../../utils/constants'
import CandidateMessaging from '../messages/CandidateMessaging'

const CandidateCard = ({ candidate }) => {
  const [showMessaging, setShowMessaging] = useState(false);

  const getStatusColor = (status) => {
    switch (status) {
      case CANDIDATE_STATUS.ACTIVE:
        return 'bg-green-100 text-green-800'
      case CANDIDATE_STATUS.INACTIVE:
        return 'bg-gray-100 text-gray-800'
      case CANDIDATE_STATUS.HIRED:
        return 'bg-blue-100 text-blue-800'
      case CANDIDATE_STATUS.REJECTED:
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            <Link 
              to={`/candidates/${candidate.id}`}
              className="hover:text-indigo-600"
            >
              {candidate.name}
            </Link>
          </h3>
          
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Email:</span> {candidate.email}
            </p>
            
            {candidate.phone && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Phone:</span> {candidate.phone}
              </p>
            )}
            
            {candidate.experience && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Experience:</span> {candidate.experience} years
              </p>
            )}
            
            {candidate.skills && candidate.skills.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {candidate.skills.slice(0, 3).map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                  >
                    {skill}
                  </span>
                ))}
                {candidate.skills.length > 3 && (
                  <span className="text-xs text-gray-500">
                    +{candidate.skills.length - 3} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex flex-col items-end space-y-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(candidate.status)}`}>
            {candidate.status}
          </span>
          
          <p className="text-xs text-gray-500">
            Added {formatDate(candidate.createdAt)}
          </p>
        </div>
      </div>
      
      {candidate.assignedUsers && candidate.assignedUsers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-2">
            <span className="font-medium">Assigned to:</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {candidate.assignedUsers.map((user, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
              >
                {user.name}
              </span>
            ))}
          </div>
        </div>
      )}
      
      {/* Actions */}
      <div className="mt-4 flex space-x-2">
        <Link
          to={`/candidates/${candidate.id}`}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          View Details
        </Link>
        
        <button
          onClick={() => setShowMessaging(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Discuss
        </button>
      </div>
      
      {/* Messaging Modal */}
      <CandidateMessaging
        candidate={candidate}
        isOpen={showMessaging}
        onClose={() => setShowMessaging(false)}
      />
    </div>
  )
}

export default CandidateCard
