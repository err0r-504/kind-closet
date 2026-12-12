using kind_closet.Models.Enums;

namespace kind_closet.Services.Interfaces;

public enum ListingTrigger
{
    Publish,           // Draft -> Published
    Reserve,           // Published -> Reserved
    CancelReservation, // Reserved / Transferred -> Published
    MarkTransferred,   // Reserved -> Transferred (подтвердила одна сторона)
    Complete,          // Reserved / Transferred -> Completed (подтвердили обе стороны)
    Cancel,            // Любой незавершённый -> Cancelled
    RequestChanges,    // Draft / Published -> ChangesRequested (модератор вернул на доработку)
    Resubmit           // ChangesRequested -> Draft (автор исправил и отправил повторно)
}

public interface IListingStateMachine
{
    ListingStatus CurrentState { get; }
    bool CanFire(ListingTrigger trigger);
    ListingStatus Fire(ListingTrigger trigger);
}