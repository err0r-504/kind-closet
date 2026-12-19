using kind_closet.Models.Enums;

namespace kind_closet.Services.Interfaces;

public enum ListingTrigger
{
    SubmitForModeration, // Draft -> OnModeration
    Publish,             // OnModeration -> Published (одобрено модератором)
    Reject,              // OnModeration / ChangesRequested -> Rejected (отклонено модератором)
    Reserve,             // Published -> Reserved
    CancelReservation,   // Reserved / Transferred -> Published
    MarkTransferred,     // Reserved -> Transferred (подтвердила одна сторона)
    Complete,            // Reserved / Transferred -> Completed (подтвердили обе стороны)
    Cancel,              // Любой незавершённый -> Cancelled
    RequestChanges,      // OnModeration / Published -> ChangesRequested (модератор вернул на доработку)
    Resubmit,            // ChangesRequested -> OnModeration (автор исправил и отправил повторно)
    Republish            // Cancelled / Published -> Published (повторная публикация / продление)
}

public interface IListingStateMachine
{
    ListingStatus CurrentState { get; }
    bool CanFire(ListingTrigger trigger);
    ListingStatus Fire(ListingTrigger trigger);
}