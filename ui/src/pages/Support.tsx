import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Drawer, Input, Popconfirm, Select, Space, Spin, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import type { SupportStatus, SupportTicket, SupportTicketDetail } from '../types';
import { closeSupportTicket, getSupportImageBlob, getSupportTicket, getSupportTickets, replySupportTicket } from '../api';

const { Title, Paragraph, Text } = Typography;

const STATUS: Record<SupportStatus, { label: string; color: string }> = {
  open: { label: 'Needs reply', color: 'orange' },
  answered: { label: 'Answered', color: 'blue' },
  closed: { label: 'Closed', color: 'default' },
};

const MAX_REPLY = 2000;

// A listener's screenshot: loaded with the admin token, shown small, opens full size in a new tab.
function Screenshot({ filename }: { filename: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    getSupportImageBlob(filename)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [filename]);

  if (failed) return <Text type="secondary">(screenshot could not be loaded)</Text>;
  if (!url) return <Spin size="small" />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="Screenshot from the listener" style={{ maxWidth: 240, maxHeight: 240, borderRadius: 4, marginTop: 6, display: 'block' }} />
    </a>
  );
}

function Conversation({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [ticket, setTicket] = useState<SupportTicketDetail | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setTicket(null);
    setReply('');
    getSupportTicket(id)
      .then(setTicket)
      .catch((e) => message.error(e?.message || 'Failed to load the ticket'));
  }, [id]);

  if (!ticket) return <Spin />;

  const send = async () => {
    if (!reply.trim()) return;
    setSending(true);
    try {
      setTicket(await replySupportTicket(id, reply.trim()));
      setReply('');
      message.success('Reply sent to the listener\'s in-app inbox');
      onChanged();
    } catch (e: any) {
      message.error(e?.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const close = async () => {
    try {
      await closeSupportTicket(id);
      setTicket({ ...ticket, status: 'closed' });
      message.success('Ticket closed');
      onChanged();
    } catch (e: any) {
      message.error(e?.message || 'Failed to close');
    }
  };

  const closed = ticket.status === 'closed';

  return (
    <div>
      <Space direction="vertical" size={2} style={{ marginBottom: 16 }}>
        <Text strong>{ticket.user_name || 'Listener'}</Text>
        <Text type="secondary">{ticket.user_email}</Text>
        <Space>
          <Tag>{ticket.category}</Tag>
          <Tag color={STATUS[ticket.status].color}>{STATUS[ticket.status].label}</Tag>
        </Space>
      </Space>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
        {ticket.messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.sender === 'admin' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              background: m.sender === 'admin' ? '#e6f4ff' : '#f5f5f5',
              borderRadius: 8,
              padding: '8px 12px',
            }}
          >
            <div style={{ whiteSpace: 'pre-wrap' }}>{m.body}</div>
            {m.image && <Screenshot filename={m.image} />}
            <Text type="secondary" style={{ fontSize: 12 }}>
              {m.sender === 'admin' ? 'Support' : ticket.user_name || 'Listener'} · {dayjs(m.created_at).format('DD MMM, HH:mm')}
            </Text>
          </div>
        ))}
      </div>

      {closed ? (
        <Alert type="info" showIcon message="This ticket is closed. The listener can open a new one if they need more help." />
      ) : (
        <>
          <Input.TextArea
            rows={4}
            value={reply}
            maxLength={MAX_REPLY}
            showCount
            placeholder="Write a reply"
            onChange={(e) => setReply(e.target.value)}
          />
          <Space style={{ marginTop: 12 }}>
            <Button type="primary" loading={sending} disabled={!reply.trim()} onClick={send}>
              Send reply
            </Button>
            <Popconfirm
              title="Close this ticket?"
              description="The listener can't add to it afterwards; they would open a new one."
              okText="Close ticket"
              onConfirm={close}
            >
              <Button>Close ticket</Button>
            </Popconfirm>
          </Space>
          <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>
            The reply appears in the listener's in-app inbox. No push notification is sent.
          </Paragraph>
        </>
      )}
    </div>
  );
}

export default function Support() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | undefined>('open');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTickets(await getSupportTickets(status));
    } catch (e: any) {
      message.error(e?.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    {
      title: 'Last message',
      dataIndex: 'last_message_at',
      key: 'last_message_at',
      width: 150,
      render: (v: string) => dayjs(v).format('DD MMM, HH:mm'),
    },
    { title: 'Subject', dataIndex: 'subject', key: 'subject' },
    {
      title: 'Listener',
      key: 'user',
      width: 270,
      render: (_: unknown, t: SupportTicket) => (
        <div>
          <div>{t.user_name || '-'}</div>
          <Text type="secondary">{t.user_email}</Text>
        </div>
      ),
    },
    { title: 'Category', dataIndex: 'category', key: 'category', width: 110, render: (v: string) => <Tag>{v}</Tag> },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (v: SupportStatus) => <Tag color={STATUS[v].color}>{STATUS[v].label}</Tag>,
    },
  ];

  return (
    <div>
      <Title level={3} style={{ marginTop: 0 }}>Support</Title>
      <Paragraph type="secondary">
        Messages from listeners. Open a ticket to read the conversation and reply. Replies show up in the listener's
        in-app inbox.
      </Paragraph>
      <Space style={{ marginBottom: 16 }}>
        <Select
          allowClear
          value={status}
          placeholder="All tickets"
          style={{ width: 160 }}
          options={(Object.keys(STATUS) as SupportStatus[]).map((v) => ({ value: v, label: STATUS[v].label }))}
          onChange={setStatus}
        />
        <Button onClick={load}>Refresh</Button>
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={tickets}
        pagination={{ pageSize: 20, showSizeChanger: false }}
        onRow={(t) => ({ onClick: () => setOpenId(t.id), style: { cursor: 'pointer' } })}
        locale={{ emptyText: status === 'open' ? 'No tickets are waiting for a reply' : 'No tickets' }}
      />
      <Drawer
        title="Ticket"
        width={520}
        open={!!openId}
        onClose={() => setOpenId(null)}
        destroyOnClose
      >
        {openId && <Conversation id={openId} onChanged={load} />}
      </Drawer>
    </div>
  );
}
