'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import {
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  Rss
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface EventType {
  id: string
  name: string
  color: string
}

interface CalendarFeed {
  id: string
  name: string
  url: string
  syncIntervalMinutes: number
  lastSyncAt: string | null
  lastSyncStatus: string | null
  lastSyncError: string | null
  isActive: boolean
  eventType: EventType
}

export default function CalendarPage() {
  const [feeds, setFeeds] = useState<CalendarFeed[]>([])
  const [eventTypes, setEventTypes] = useState<EventType[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Add feed dialog
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newFeedName, setNewFeedName] = useState('')
  const [newFeedUrl, setNewFeedUrl] = useState('')
  const [newFeedEventType, setNewFeedEventType] = useState('')
  const [newFeedInterval, setNewFeedInterval] = useState('15')

  // Add event type dialog
  const [eventTypeDialogOpen, setEventTypeDialogOpen] = useState(false)
  const [isCreatingEventType, setIsCreatingEventType] = useState(false)
  const [newEventTypeName, setNewEventTypeName] = useState('')
  const [newEventTypeColor, setNewEventTypeColor] = useState('#3b82f6')

  // Edit feed dialog
  const [editingFeed, setEditingFeed] = useState<CalendarFeed | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editFeedName, setEditFeedName] = useState('')
  const [editFeedUrl, setEditFeedUrl] = useState('')
  const [editFeedEventType, setEditFeedEventType] = useState('')
  const [editFeedInterval, setEditFeedInterval] = useState('15')

  // Syncing state
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set())

  const [error, setError] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [feedsRes, eventTypesRes] = await Promise.all([
        fetch('/api/feeds'),
        fetch('/api/event-types')
      ])

      const [feedsData, eventTypesData] = await Promise.all([
        feedsRes.json(),
        eventTypesRes.json()
      ])

      if (feedsData.success) setFeeds(feedsData.data)
      if (eventTypesData.success) setEventTypes(eventTypesData.data)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateFeed = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newFeedName || !newFeedUrl || !newFeedEventType) {
      setError('Please fill in all required fields')
      return
    }

    setIsCreating(true)
    setError('')

    try {
      const response = await fetch('/api/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFeedName,
          url: newFeedUrl,
          eventTypeId: newFeedEventType,
          syncIntervalMinutes: parseInt(newFeedInterval)
        })
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to create feed')
        return
      }

      setFeeds([...feeds, data.data])
      setAddDialogOpen(false)
      resetAddForm()
      toast.success('Feed added successfully')

      // Auto-sync the new feed
      handleSync(data.data.id)
    } catch {
      setError('Something went wrong')
    } finally {
      setIsCreating(false)
    }
  }

  const resetAddForm = () => {
    setNewFeedName('')
    setNewFeedUrl('')
    setNewFeedEventType('')
    setNewFeedInterval('15')
    setError('')
  }

  const handleCreateEventType = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newEventTypeName) {
      return
    }

    setIsCreatingEventType(true)

    try {
      const response = await fetch('/api/event-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newEventTypeName,
          color: newEventTypeColor
        })
      })

      const data = await response.json()

      if (data.success) {
        setEventTypes([...eventTypes, data.data])
        setNewFeedEventType(data.data.id)
        setEventTypeDialogOpen(false)
        setNewEventTypeName('')
        setNewEventTypeColor('#3b82f6')
        toast.success('Event type created')
      }
    } catch {
      toast.error('Failed to create event type')
    } finally {
      setIsCreatingEventType(false)
    }
  }

  const handleSync = async (feedId: string) => {
    setSyncingIds(prev => new Set(prev).add(feedId))

    try {
      const response = await fetch(`/api/feeds/${feedId}/sync`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        // Update the feed in state
        setFeeds(feeds.map(f => f.id === feedId ? data.data.feed : f))
        toast.success(`Synced ${data.data.synced.total} events`)
      } else {
        toast.error(data.error || 'Sync failed')
        // Refresh to get updated status
        fetchData()
      }
    } catch {
      toast.error('Sync failed')
    } finally {
      setSyncingIds(prev => {
        const next = new Set(prev)
        next.delete(feedId)
        return next
      })
    }
  }

  const handleDelete = async (feedId: string) => {
    try {
      const response = await fetch(`/api/feeds/${feedId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setFeeds(feeds.filter(f => f.id !== feedId))
        toast.success('Feed deleted')
      } else {
        toast.error(data.error || 'Failed to delete')
      }
    } catch {
      toast.error('Failed to delete')
    }
  }

  const openEditDialog = (feed: CalendarFeed) => {
    setEditingFeed(feed)
    setEditFeedName(feed.name)
    setEditFeedUrl(feed.url)
    setEditFeedEventType(feed.eventType.id)
    setEditFeedInterval(feed.syncIntervalMinutes.toString())
    setEditDialogOpen(true)
  }

  const handleUpdateFeed = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFeed) return

    setIsCreating(true)

    try {
      const response = await fetch(`/api/feeds/${editingFeed.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editFeedName,
          url: editFeedUrl,
          eventTypeId: editFeedEventType,
          syncIntervalMinutes: parseInt(editFeedInterval)
        })
      })

      const data = await response.json()

      if (data.success) {
        setFeeds(feeds.map(f => f.id === editingFeed.id ? data.data : f))
        setEditDialogOpen(false)
        toast.success('Feed updated')
      } else {
        toast.error(data.error || 'Failed to update')
      }
    } catch {
      toast.error('Failed to update')
    } finally {
      setIsCreating(false)
    }
  }

  const getSyncStatusIcon = (feed: CalendarFeed) => {
    if (!feed.lastSyncAt) {
      return <Clock className="w-4 h-4 text-slate-400" />
    }
    if (feed.lastSyncStatus === 'success') {
      return <CheckCircle className="w-4 h-4 text-green-500" />
    }
    return <AlertCircle className="w-4 h-4 text-red-500" />
  }

  const getLastSyncText = (feed: CalendarFeed) => {
    if (!feed.lastSyncAt) return 'Never synced'
    return `Last synced ${formatDistanceToNow(new Date(feed.lastSyncAt), { addSuffix: true })}`
  }

  if (isLoading) {
    return <div className="text-center py-12 text-slate-500">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
          <p className="text-slate-500">Manage calendar feeds and events</p>
        </div>

        <Dialog open={addDialogOpen} onOpenChange={(open) => {
          setAddDialogOpen(open)
          if (!open) resetAddForm()
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Feed
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Calendar Feed</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateFeed} className="space-y-4">
              <div>
                <Label htmlFor="feed-name">Name *</Label>
                <Input
                  id="feed-name"
                  value={newFeedName}
                  onChange={(e) => setNewFeedName(e.target.value)}
                  placeholder="e.g., Bookings from Airbnb"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="feed-url">iCal URL *</Label>
                <Input
                  id="feed-url"
                  type="url"
                  value={newFeedUrl}
                  onChange={(e) => setNewFeedUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Event Type *</Label>
                <div className="flex gap-2 mt-1">
                  <Select value={newFeedEventType} onValueChange={setNewFeedEventType}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {eventTypes.map(et => (
                        <SelectItem key={et.id} value={et.id}>
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: et.color }}
                            />
                            {et.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setEventTypeDialogOpen(true)}
                  >
                    +
                  </Button>
                </div>
              </div>

              <div>
                <Label>Sync Interval</Label>
                <Select value={newFeedInterval} onValueChange={setNewFeedInterval}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">Every 15 minutes</SelectItem>
                    <SelectItem value="30">Every 30 minutes</SelectItem>
                    <SelectItem value="60">Every hour</SelectItem>
                    <SelectItem value="360">Every 6 hours</SelectItem>
                    <SelectItem value="1440">Every 24 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {error && <p className="text-red-500 text-sm">{error}</p>}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Adding...' : 'Add Feed'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Feeds list */}
      {feeds.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Rss className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 mb-4">
              No calendar feeds yet. Add an iCal feed to sync events from external calendars.
            </p>
            <Button onClick={() => setAddDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add your first feed
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {feeds.map(feed => (
            <Card key={feed.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-slate-900">{feed.name}</h3>
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: feed.eventType.color,
                          color: feed.eventType.color
                        }}
                      >
                        {feed.eventType.name}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500 mt-1 truncate max-w-md">
                      {feed.url}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                      <span className="flex items-center gap-1">
                        {getSyncStatusIcon(feed)}
                        {getLastSyncText(feed)}
                      </span>
                      <span>·</span>
                      <span>Syncs every {feed.syncIntervalMinutes} mins</span>
                    </div>
                    {feed.lastSyncStatus === 'failed' && feed.lastSyncError && (
                      <p className="text-sm text-red-500 mt-1">
                        Error: {feed.lastSyncError}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSync(feed.id)}
                      disabled={syncingIds.has(feed.id)}
                    >
                      <RefreshCw className={`w-4 h-4 ${syncingIds.has(feed.id) ? 'animate-spin' : ''}`} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(feed)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete feed?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will delete the feed &quot;{feed.name}&quot;. Events already synced will remain in your calendar.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(feed.id)}
                            className="bg-red-500 hover:bg-red-600"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Feed Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Feed</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateFeed} className="space-y-4">
            <div>
              <Label htmlFor="edit-feed-name">Name *</Label>
              <Input
                id="edit-feed-name"
                value={editFeedName}
                onChange={(e) => setEditFeedName(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="edit-feed-url">iCal URL *</Label>
              <Input
                id="edit-feed-url"
                type="url"
                value={editFeedUrl}
                onChange={(e) => setEditFeedUrl(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label>Event Type</Label>
              <Select value={editFeedEventType} onValueChange={setEditFeedEventType}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventTypes.map(et => (
                    <SelectItem key={et.id} value={et.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: et.color }}
                        />
                        {et.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Sync Interval</Label>
              <Select value={editFeedInterval} onValueChange={setEditFeedInterval}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                  <SelectItem value="360">Every 6 hours</SelectItem>
                  <SelectItem value="1440">Every 24 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Event Type Dialog */}
      <Dialog open={eventTypeDialogOpen} onOpenChange={setEventTypeDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Event Type</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEventType} className="space-y-4">
            <div>
              <Label htmlFor="event-type-name">Name *</Label>
              <Input
                id="event-type-name"
                value={newEventTypeName}
                onChange={(e) => setNewEventTypeName(e.target.value)}
                placeholder="e.g., Guest Stays"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="event-type-color">Color</Label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="color"
                  id="event-type-color"
                  value={newEventTypeColor}
                  onChange={(e) => setNewEventTypeColor(e.target.value)}
                  className="w-10 h-10 rounded border cursor-pointer"
                />
                <Input
                  value={newEventTypeColor}
                  onChange={(e) => setNewEventTypeColor(e.target.value)}
                  className="flex-1"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEventTypeDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingEventType}>
                {isCreatingEventType ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
