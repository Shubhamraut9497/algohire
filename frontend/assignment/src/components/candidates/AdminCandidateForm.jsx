import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

const AdminCandidateForm = ({ candidate, onSubmit, onCancel, isSubmitting, submitText = "Create Candidate" }) => {
  const { isAdmin } = useAuth()

  const [formData, setFormData] = useState({
    // Basic Information
    name: candidate?.name || '',
    email: candidate?.email || '',
    phone: candidate?.phone || '',
    alternatePhone: candidate?.alternatePhone || '',
    
    // Professional Information
    position: candidate?.position || '',
    currentCompany: candidate?.currentCompany || '',
    currentJobTitle: candidate?.currentJobTitle || '',
    noticePeriod: candidate?.noticePeriod || '',
    
    // Experience
    totalExperience: candidate?.experience?.total || '',
    relevantExperience: candidate?.experience?.relevant || '',
    
    // Education
    degree: candidate?.education?.degree || '',
    institution: candidate?.education?.institution || '',
    graduationYear: candidate?.education?.graduationYear || '',
    
    // Skills
    skills: candidate?.skills || [],
    certifications: candidate?.certifications || [],
    
    // Location
    currentCity: candidate?.location?.current?.city || '',
    currentState: candidate?.location?.current?.state || '',
    currentCountry: candidate?.location?.current?.country || '',
    zipCode: candidate?.location?.current?.zipCode || '',
    willingToRelocate: candidate?.location?.preferred?.willingToRelocate || false,
    remoteWork: candidate?.location?.preferred?.remoteWork || 'no',
    
    // Salary
    currentSalary: candidate?.salary?.current?.amount || '',
    expectedSalary: candidate?.salary?.expected?.amount || '',
    currency: candidate?.salary?.expected?.currency || 'USD',
    salaryNegotiable: candidate?.salary?.negotiable || true,
    
    // Recruitment Information
    status: candidate?.status || 'new',
    source: candidate?.source || 'other',
    priority: candidate?.priority || 'medium',
    recruiterNotes: candidate?.recruiterNotes || '',
    
    // Portfolio
    portfolioUrl: candidate?.portfolio?.url || '',
    portfolioDescription: candidate?.portfolio?.description || '',
    
    // References
    references: candidate?.references || [],
    
    // Tags
    tags: candidate?.tags || []
  })

  const [skillInput, setSkillInput] = useState('')
  const [skillLevel, setSkillLevel] = useState('intermediate')
  const [skillExperience, setSkillExperience] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [referenceForm, setReferenceForm] = useState({
    name: '',
    company: '',
    position: '',
    email: '',
    phone: '',
    relationship: ''
  })
  const [showReferenceForm, setShowReferenceForm] = useState(false)
  const [errors, setErrors] = useState({})

  // Only allow admin access
  if (!isAdmin()) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 text-lg">Access Denied: Admin privileges required to create candidates.</p>
      </div>
    )
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handleAddSkill = () => {
    if (skillInput.trim()) {
      const newSkill = {
        name: skillInput.trim(),
        level: skillLevel,
        yearsOfExperience: skillExperience ? parseInt(skillExperience) : 0
      }
      
      // Check if skill already exists
      const existingSkill = formData.skills.find(skill => 
        skill.name.toLowerCase() === newSkill.name.toLowerCase()
      )
      
      if (!existingSkill) {
        setFormData(prev => ({
          ...prev,
          skills: [...prev.skills, newSkill]
        }))
        setSkillInput('')
        setSkillLevel('intermediate')
        setSkillExperience('')
      }
    }
  }

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill.name !== skillToRemove.name)
    }))
  }

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }))
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const handleReferenceInputChange = (e) => {
    const { name, value } = e.target
    setReferenceForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleAddReference = () => {
    if (referenceForm.name.trim() && referenceForm.email.trim()) {
      setFormData(prev => ({
        ...prev,
        references: [...prev.references, { ...referenceForm }]
      }))
      setReferenceForm({
        name: '',
        company: '',
        position: '',
        email: '',
        phone: '',
        relationship: ''
      })
      setShowReferenceForm(false)
    }
  }

  const handleRemoveReference = (index) => {
    setFormData(prev => ({
      ...prev,
      references: prev.references.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Transform data to match backend schema
    const transformedData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      alternatePhone: formData.alternatePhone,
      position: formData.position,
      currentCompany: formData.currentCompany,
      currentJobTitle: formData.currentJobTitle,
      noticePeriod: formData.noticePeriod,
      experience: {
        total: formData.totalExperience ? parseInt(formData.totalExperience) : 0,
        relevant: formData.relevantExperience ? parseInt(formData.relevantExperience) : 0
      },
      education: {
        degree: formData.degree,
        institution: formData.institution,
        graduationYear: formData.graduationYear ? parseInt(formData.graduationYear) : null
      },
      skills: formData.skills,
      certifications: formData.certifications,
      location: {
        current: {
          city: formData.currentCity,
          state: formData.currentState,
          country: formData.currentCountry,
          zipCode: formData.zipCode
        },
        preferred: {
          willingToRelocate: formData.willingToRelocate,
          remoteWork: formData.remoteWork
        }
      },
      salary: {
        current: {
          amount: formData.currentSalary ? parseInt(formData.currentSalary) : null,
          currency: formData.currency
        },
        expected: {
          amount: formData.expectedSalary ? parseInt(formData.expectedSalary) : null,
          currency: formData.currency
        },
        negotiable: formData.salaryNegotiable
      },
      status: formData.status,
      source: formData.source,
      priority: formData.priority,
      recruiterNotes: formData.recruiterNotes,
      portfolio: {
        url: formData.portfolioUrl,
        description: formData.portfolioDescription
      },
      references: formData.references,
      tags: formData.tags
    }

    // Basic validation
    const requiredFields = ['name', 'email', 'position']
    const newErrors = {}
    
    requiredFields.forEach(field => {
      if (!transformedData[field] || transformedData[field].trim() === '') {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`
      }
    })

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      await onSubmit(transformedData)
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  return (
    <div className="max-w-6xl mx-auto bg-white shadow-lg rounded-lg p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          {candidate ? 'Edit Candidate' : 'Create New Candidate'}
        </h2>
        <p className="text-gray-600">Admin Panel - Complete candidate information form</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                id="name"
                value={formData.name}
                onChange={handleInputChange}
                className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm ${
                  errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''
                }`}
                placeholder="Enter candidate's full name"
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                id="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm ${
                  errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''
                }`}
                placeholder="Enter candidate's email"
              />
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Primary Phone
              </label>
              <input
                type="tel"
                name="phone"
                id="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter primary phone number"
              />
            </div>

            <div>
              <label htmlFor="alternatePhone" className="block text-sm font-medium text-gray-700">
                Alternate Phone
              </label>
              <input
                type="tel"
                name="alternatePhone"
                id="alternatePhone"
                value={formData.alternatePhone}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter alternate phone number"
              />
            </div>
          </div>
        </div>

        {/* Professional Information Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Professional Information</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="position" className="block text-sm font-medium text-gray-700">
                Applied Position *
              </label>
              <input
                type="text"
                name="position"
                id="position"
                value={formData.position}
                onChange={handleInputChange}
                className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm ${
                  errors.position ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''
                }`}
                placeholder="Enter position applying for"
              />
              {errors.position && <p className="mt-1 text-sm text-red-600">{errors.position}</p>}
            </div>

            <div>
              <label htmlFor="currentCompany" className="block text-sm font-medium text-gray-700">
                Current Company
              </label>
              <input
                type="text"
                name="currentCompany"
                id="currentCompany"
                value={formData.currentCompany}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter current company"
              />
            </div>

            <div>
              <label htmlFor="currentJobTitle" className="block text-sm font-medium text-gray-700">
                Current Job Title
              </label>
              <input
                type="text"
                name="currentJobTitle"
                id="currentJobTitle"
                value={formData.currentJobTitle}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter current job title"
              />
            </div>

            <div>
              <label htmlFor="noticePeriod" className="block text-sm font-medium text-gray-700">
                Notice Period
              </label>
              <select
                name="noticePeriod"
                id="noticePeriod"
                value={formData.noticePeriod}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="">Select notice period</option>
                <option value="immediate">Immediate</option>
                <option value="15-days">15 Days</option>
                <option value="1-month">1 Month</option>
                <option value="2-months">2 Months</option>
                <option value="3-months">3 Months</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Experience Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Experience & Education</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="totalExperience" className="block text-sm font-medium text-gray-700">
                Total Experience (Years)
              </label>
              <input
                type="number"
                name="totalExperience"
                id="totalExperience"
                value={formData.totalExperience}
                onChange={handleInputChange}
                min="0"
                max="50"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="0"
              />
            </div>

            <div>
              <label htmlFor="relevantExperience" className="block text-sm font-medium text-gray-700">
                Relevant Experience (Years)
              </label>
              <input
                type="number"
                name="relevantExperience"
                id="relevantExperience"
                value={formData.relevantExperience}
                onChange={handleInputChange}
                min="0"
                max="50"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="0"
              />
            </div>

            <div>
              <label htmlFor="degree" className="block text-sm font-medium text-gray-700">
                Highest Degree
              </label>
              <input
                type="text"
                name="degree"
                id="degree"
                value={formData.degree}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="e.g., Bachelor's in Computer Science"
              />
            </div>

            <div>
              <label htmlFor="institution" className="block text-sm font-medium text-gray-700">
                Institution
              </label>
              <input
                type="text"
                name="institution"
                id="institution"
                value={formData.institution}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter institution name"
              />
            </div>

            <div>
              <label htmlFor="graduationYear" className="block text-sm font-medium text-gray-700">
                Graduation Year
              </label>
              <input
                type="number"
                name="graduationYear"
                id="graduationYear"
                value={formData.graduationYear}
                onChange={handleInputChange}
                min="1950"
                max={new Date().getFullYear() + 10}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="e.g., 2020"
              />
            </div>
          </div>
        </div>

        {/* Skills Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Skills & Technologies</h3>
          
          <div className="mb-4">
            <div className="flex flex-wrap gap-2 mb-3">
              {formData.skills.map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800"
                >
                  {skill.name} ({skill.level})
                  {skill.yearsOfExperience > 0 && ` - ${skill.yearsOfExperience}y`}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full text-indigo-400 hover:bg-indigo-200 hover:text-indigo-500"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter skill name"
              />
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
              <input
                type="number"
                value={skillExperience}
                onChange={(e) => setSkillExperience(e.target.value)}
                min="0"
                max="50"
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Years exp"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Add Skill
              </button>
            </div>
          </div>
        </div>

        {/* Location Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Location & Preferences</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="currentCity" className="block text-sm font-medium text-gray-700">
                Current City
              </label>
              <input
                type="text"
                name="currentCity"
                id="currentCity"
                value={formData.currentCity}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter city"
              />
            </div>

            <div>
              <label htmlFor="currentState" className="block text-sm font-medium text-gray-700">
                State/Province
              </label>
              <input
                type="text"
                name="currentState"
                id="currentState"
                value={formData.currentState}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter state"
              />
            </div>

            <div>
              <label htmlFor="currentCountry" className="block text-sm font-medium text-gray-700">
                Country
              </label>
              <input
                type="text"
                name="currentCountry"
                id="currentCountry"
                value={formData.currentCountry}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter country"
              />
            </div>

            <div>
              <label htmlFor="remoteWork" className="block text-sm font-medium text-gray-700">
                Remote Work Preference
              </label>
              <select
                name="remoteWork"
                id="remoteWork"
                value={formData.remoteWork}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="no">Office Only</option>
                <option value="hybrid">Hybrid</option>
                <option value="fully-remote">Fully Remote</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                name="willingToRelocate"
                checked={formData.willingToRelocate}
                onChange={handleInputChange}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Willing to relocate</span>
            </label>
          </div>
        </div>

        {/* Salary Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Salary Information</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <label htmlFor="currentSalary" className="block text-sm font-medium text-gray-700">
                Current Salary
              </label>
              <input
                type="number"
                name="currentSalary"
                id="currentSalary"
                value={formData.currentSalary}
                onChange={handleInputChange}
                min="0"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter current salary"
              />
            </div>

            <div>
              <label htmlFor="expectedSalary" className="block text-sm font-medium text-gray-700">
                Expected Salary
              </label>
              <input
                type="number"
                name="expectedSalary"
                id="expectedSalary"
                value={formData.expectedSalary}
                onChange={handleInputChange}
                min="0"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter expected salary"
              />
            </div>

            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-gray-700">
                Currency
              </label>
              <select
                name="currency"
                id="currency"
                value={formData.currency}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
                <option value="CAD">CAD</option>
                <option value="AUD">AUD</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                name="salaryNegotiable"
                checked={formData.salaryNegotiable}
                onChange={handleInputChange}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Salary is negotiable</span>
            </label>
          </div>
        </div>

        {/* Recruitment Information */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Recruitment Information</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                Current Status
              </label>
              <select
                name="status"
                id="status"
                value={formData.status}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="screening">Screening</option>
                <option value="interviewing">Interviewing</option>
                <option value="technical-test">Technical Test</option>
                <option value="final-round">Final Round</option>
                <option value="offered">Offered</option>
                <option value="hired">Hired</option>
                <option value="rejected">Rejected</option>
                <option value="withdrawn">Withdrawn</option>
                <option value="on-hold">On Hold</option>
              </select>
            </div>

            <div>
              <label htmlFor="source" className="block text-sm font-medium text-gray-700">
                Source
              </label>
              <select
                name="source"
                id="source"
                value={formData.source}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="job-board">Job Board</option>
                <option value="referral">Referral</option>
                <option value="linkedin">LinkedIn</option>
                <option value="company-website">Company Website</option>
                <option value="recruiter">Recruiter</option>
                <option value="social-media">Social Media</option>
                <option value="career-fair">Career Fair</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700">
                Priority
              </label>
              <select
                name="priority"
                id="priority"
                value={formData.priority}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="recruiterNotes" className="block text-sm font-medium text-gray-700">
              Recruiter Notes
            </label>
            <textarea
              name="recruiterNotes"
              id="recruiterNotes"
              rows={4}
              value={formData.recruiterNotes}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              placeholder="Add any notes about the candidate"
            />
          </div>
        </div>

        {/* Portfolio Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Portfolio & Additional Information</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="portfolioUrl" className="block text-sm font-medium text-gray-700">
                Portfolio URL
              </label>
              <input
                type="url"
                name="portfolioUrl"
                id="portfolioUrl"
                value={formData.portfolioUrl}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="https://portfolio.example.com"
              />
            </div>

            <div>
              <label htmlFor="portfolioDescription" className="block text-sm font-medium text-gray-700">
                Portfolio Description
              </label>
              <input
                type="text"
                name="portfolioDescription"
                id="portfolioDescription"
                value={formData.portfolioDescription}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Brief description of portfolio"
              />
            </div>
          </div>
        </div>

        {/* Tags Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Tags</h3>
          <div className="mb-4">
            <div className="flex flex-wrap gap-2 mb-3">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full text-green-400 hover:bg-green-200 hover:text-green-500"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                placeholder="Add a tag and press Enter"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Add Tag
              </button>
            </div>
          </div>
        </div>

        {/* References Section */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">References</h3>
          
          {formData.references.length > 0 && (
            <div className="mb-4 space-y-3">
              {formData.references.map((reference, index) => (
                <div key={index} className="bg-white p-3 rounded border flex justify-between items-center">
                  <div>
                    <span className="font-medium">{reference.name}</span>
                    {reference.position && reference.company && (
                      <span className="text-gray-600"> - {reference.position} at {reference.company}</span>
                    )}
                    <div className="text-sm text-gray-500">
                      {reference.email} {reference.phone && `• ${reference.phone}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveReference(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {!showReferenceForm ? (
            <button
              type="button"
              onClick={() => setShowReferenceForm(true)}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Add Reference
            </button>
          ) : (
            <div className="bg-white p-4 rounded border space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  name="name"
                  value={referenceForm.name}
                  onChange={handleReferenceInputChange}
                  placeholder="Reference name *"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <input
                  type="email"
                  name="email"
                  value={referenceForm.email}
                  onChange={handleReferenceInputChange}
                  placeholder="Email address *"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <input
                  type="text"
                  name="company"
                  value={referenceForm.company}
                  onChange={handleReferenceInputChange}
                  placeholder="Company"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <input
                  type="text"
                  name="position"
                  value={referenceForm.position}
                  onChange={handleReferenceInputChange}
                  placeholder="Position"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <input
                  type="tel"
                  name="phone"
                  value={referenceForm.phone}
                  onChange={handleReferenceInputChange}
                  placeholder="Phone number"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <input
                  type="text"
                  name="relationship"
                  value={referenceForm.relationship}
                  onChange={handleReferenceInputChange}
                  placeholder="Relationship (e.g., Manager, Colleague)"
                  className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddReference}
                  className="px-3 py-1 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowReferenceForm(false)}
                  className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-3 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : submitText}
          </button>
        </div>
      </form>
    </div>
  )
}

export default AdminCandidateForm
