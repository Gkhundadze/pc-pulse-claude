// Functions of macOS that Swift does not see by itself. None of them needs administrator rights.
#include <CoreFoundation/CoreFoundation.h>
#include <IOKit/IOKitLib.h>
#include <IOKit/hidsystem/IOHIDEventSystemClient.h>
#include <IOKit/hidsystem/IOHIDServiceClient.h>
#include <libproc.h>
#include <net/if.h>
#include <net/if_dl.h>
#include <net/route.h>
#include <sys/resource.h>
#include <sys/sysctl.h>

// Energy counters of the chip (libIOReport, the same source that powermetrics and macmon read).
typedef struct IOReportSubscription *IOReportSubscriptionRef;
CF_IMPLICIT_BRIDGING_ENABLED
CFMutableDictionaryRef _Nullable IOReportCopyChannelsInGroup(CFStringRef _Nonnull group, CFStringRef _Nullable sub, uint64_t a, uint64_t b, uint64_t c);
CFDictionaryRef _Nullable IOReportCreateSamples(IOReportSubscriptionRef _Nonnull s, CFMutableDictionaryRef _Nonnull channels, CFTypeRef _Nullable x);
CFDictionaryRef _Nullable IOReportCreateSamplesDelta(CFDictionaryRef _Nonnull a, CFDictionaryRef _Nonnull b, CFTypeRef _Nullable x);
CFStringRef _Nullable IOReportChannelGetChannelName(CFDictionaryRef _Nonnull c);
CFStringRef _Nullable IOReportChannelGetUnitLabel(CFDictionaryRef _Nonnull c);

// Temperature sensors.
IOHIDEventSystemClientRef _Nullable IOHIDEventSystemClientCreate(CFAllocatorRef _Nullable a);
CFTypeRef _Nullable IOHIDServiceClientCopyEvent(IOHIDServiceClientRef _Nonnull service, int64_t type, int32_t options, int64_t time);
CF_IMPLICIT_BRIDGING_DISABLED
IOReportSubscriptionRef _Nullable IOReportCreateSubscription(void *_Nullable a, CFMutableDictionaryRef _Nonnull channels, CFMutableDictionaryRef _Nullable *_Nonnull out, uint64_t b, CFTypeRef _Nullable c);
int64_t IOReportSimpleGetIntegerValue(CFDictionaryRef _Nonnull c, int32_t i);
int IOHIDEventSystemClientSetMatching(IOHIDEventSystemClientRef _Nonnull client, CFDictionaryRef _Nonnull match);
double IOHIDEventGetFloatValue(CFTypeRef _Nonnull event, int32_t field);
