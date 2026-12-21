import { useRef, useState } from 'react'
import { Mail, Upload, UserRound } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import api, { getErrorMessage } from '../lib/api'

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024
const PROFILE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function ProfileField({ label, value, icon: Icon }) {
  return (
    <div className="profile-field">
      <span className="profile-field-label">{label}</span>
      <div className="profile-field-value d-flex align-items-center">
        <Icon size={16} aria-hidden="true" />
        <span>{value || 'Not available'}</span>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { user, loading, updateUser } = useAuth()
  const fileInput = useRef(null)
  const [imageError, setImageError] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')

  if (loading) {
    return <div className="loading-panel d-flex align-items-center justify-content-center"><span className="spinner rounded-circle" /> Loading your profile...</div>
  }

  if (!user) {
    return <div className="alert alert-error mb-0" role="alert">Your profile information is unavailable. Please sign in again.</div>
  }

  const fullName = user.fullname || ''
  const avatarUrl = user.avatar?.url
  const backendBase = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || window.location.origin
  const backendOrigin = new URL(backendBase, window.location.origin).origin
  const avatarSource = avatarUrl?.startsWith('/')
    ? new URL(avatarUrl, backendOrigin).toString()
    : avatarUrl

  async function handleImageChange(event) {
    const image = event.target.files?.[0]
    event.target.value = ''
    setUploadError('')
    setUploadSuccess('')

    if (!image) return
    if (!PROFILE_IMAGE_TYPES.includes(image.type)) {
      setUploadError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (image.size > MAX_PROFILE_IMAGE_SIZE) {
      setUploadError('Profile images must be 5 MB or smaller.')
      return
    }

    const formData = new FormData()
    formData.append('avatar', image)
    setUploading(true)

    try {
      const response = await api.put('/auth/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      updateUser(response.data.data)
      setImageError(false)
      setUploadSuccess('Profile image updated.')
    } catch (error) {
      setUploadError(getErrorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="profile-page">
      <div className="welcome-row d-flex justify-content-between">
        <div>
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1>Profile</h1>
          <p>View your account information.</p>
        </div>
      </div>

      <article className="profile-card">
        <div className="profile-card-header d-flex align-items-center">
          <div className="profile-photo d-grid flex-shrink-0">
            {avatarUrl && !imageError
              ? <img src={avatarSource} alt={`${fullName || 'User'} profile`} onError={() => setImageError(true)} />
              : <UserRound size={38} aria-label="Default profile avatar" />}
          </div>
          <div className="profile-intro">
            <span className="eyebrow">PROFILE DETAILS</span>
            <h2>{fullName || 'Name not available'}</h2>
            <p>{user.email || 'Email not available'}</p>
          </div>
          <div className="profile-upload-actions d-flex align-items-center">
            <input
              ref={fileInput}
              className="visually-hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Choose profile image"
              onChange={handleImageChange}
            />
            <button
              type="button"
              className="btn d-inline-flex align-items-center justify-content-center btn-secondary btn-sm"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
            >
              <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload image'}
            </button>
            <small>JPEG, PNG, or WebP · Max 5 MB</small>
          </div>
        </div>

        {uploadError && <div className="alert alert-error profile-upload-message" role="alert">{uploadError}</div>}
        {uploadSuccess && <div className="alert alert-success profile-upload-message" role="status">{uploadSuccess}</div>}
        <div className="profile-fields">
          <ProfileField label="Name" value={fullName} icon={UserRound} />
          <ProfileField label="Email" value={user.email} icon={Mail} />
          <ProfileField label="Member ID" value={user._id} icon={UserRound} />
        </div>
        <p className="profile-readonly">These account details are read-only.</p>
      </article>
    </section>
  )
}
