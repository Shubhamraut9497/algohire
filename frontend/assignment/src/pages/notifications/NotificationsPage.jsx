import React from 'react';
import { Layout } from '../../components/common/Layout';
import PageTitle from '../../components/common/PageTitle';
import NotificationsList from '../../components/notifications/NotificationsList';

const NotificationsPage = () => {
  return (
    <Layout>
      <div className="space-y-6">
        <PageTitle 
          title="Notifications"
          subtitle="Stay updated with mentions and important updates"
        />
        
        <div className="bg-white rounded-lg shadow">
          <NotificationsList />
        </div>
      </div>
    </Layout>
  );
};

export default NotificationsPage;
