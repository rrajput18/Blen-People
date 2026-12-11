import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyRound, UserCheck } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import {
  changePasswordRequest,
  updateProfileRequest,
} from '../../services/authService';
import { formatAttendanceDate } from '../../utils/formatDate';

const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [profileError, setProfileError] = useState('');
  const [pwdError, setPwdError] = useState('');

  const profileForm = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user, profileForm]);

  const passwordForm = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    setProfileError('');
    try {
      await updateProfileRequest(values);
      await refreshUser();
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile');
    }
  };

  const onChangePassword = async (values) => {
    setPwdError('');
    try {
      await changePasswordRequest({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      showToast('Password updated successfully', 'success');
    } catch (err) {
      setPwdError(err.message || 'Failed to change password');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Account"
        subtitle="View your organization role, reporting line, and update account security."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Read-only Org Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-indigo-600 text-white font-semibold flex items-center justify-center shrink-0">
              {(user?.name || 'U')
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((n) => n[0].toUpperCase())
                .join('')}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {user?.name}
              </p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
              {user?.role}
            </span>
            <StatusBadge status={user?.status} />
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Department</span>
              <span className="font-medium text-slate-900">
                {user?.department?.name || 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Designation</span>
              <span className="font-medium text-slate-900">
                {user?.designation || '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reporting Manager</span>
              <span className="font-medium text-slate-900">
                {user?.manager?.name || '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Joining Date</span>
              <span className="font-medium text-slate-900">
                {formatAttendanceDate(user?.joiningDate)}
              </span>
            </div>
          </div>
        </div>

        {/* Editable Forms */}
        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
            noValidate
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserCheck className="h-4 w-4 text-indigo-600" />
              Personal Information
            </div>

            {profileError && <ErrorAlert message={profileError} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                error={profileForm.formState.errors.name?.message}
                {...profileForm.register('name', {
                  required: 'Name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
              />
              <Input
                label="Phone Number"
                error={profileForm.formState.errors.phone?.message}
                {...profileForm.register('phone')}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={profileForm.formState.isSubmitting}
              >
                {profileForm.formState.isSubmitting
                  ? 'Saving...'
                  : 'Save Changes'}
              </Button>
            </div>
          </form>

          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
            noValidate
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              Change Password
            </div>

            {pwdError && <ErrorAlert message={pwdError} />}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                type="password"
                label="Current Password"
                error={passwordForm.formState.errors.currentPassword?.message}
                {...passwordForm.register('currentPassword', {
                  required: 'Current password is required',
                })}
              />
              <Input
                type="password"
                label="New Password"
                error={passwordForm.formState.errors.newPassword?.message}
                {...passwordForm.register('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 6, message: 'Minimum 6 characters' },
                })}
              />
              <Input
                type="password"
                label="Confirm Password"
                error={passwordForm.formState.errors.confirmPassword?.message}
                {...passwordForm.register('confirmPassword', {
                  required: 'Please confirm password',
                  validate: (val) =>
                    val === passwordForm.watch('newPassword') ||
                    'Passwords do not match',
                })}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="secondary"
                disabled={passwordForm.formState.isSubmitting}
              >
                {passwordForm.formState.isSubmitting
                  ? 'Updating...'
                  : 'Update Password'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
