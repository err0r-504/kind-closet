using Stateless;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;

namespace kind_closet.Services.Implementations;

public class ListingStateMachine : IListingStateMachine
{
    private readonly StateMachine<ListingStatus, ListingTrigger> _machine;

    public ListingStatus CurrentState => _machine.State;

    public ListingStateMachine(ListingStatus initialState)
    {
        _machine = new StateMachine<ListingStatus, ListingTrigger>(initialState);

        _machine.Configure(ListingStatus.Draft)
            .Permit(ListingTrigger.SubmitForModeration, ListingStatus.OnModeration)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.OnModeration)
            .Permit(ListingTrigger.Publish, ListingStatus.Published)
            .Permit(ListingTrigger.Reject, ListingStatus.Rejected)
            .Permit(ListingTrigger.RequestChanges, ListingStatus.ChangesRequested)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.Published)
            .Permit(ListingTrigger.Reserve, ListingStatus.Reserved)
            .Permit(ListingTrigger.RequestChanges, ListingStatus.ChangesRequested)
            .PermitReentry(ListingTrigger.Republish)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.Reserved)
            .Permit(ListingTrigger.CancelReservation, ListingStatus.Published)
            .Permit(ListingTrigger.MarkTransferred, ListingStatus.Transferred)
            .Permit(ListingTrigger.Complete, ListingStatus.Completed)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.Transferred)
            .Permit(ListingTrigger.Complete, ListingStatus.Completed)
            .Permit(ListingTrigger.CancelReservation, ListingStatus.Published)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.ChangesRequested)
            .Permit(ListingTrigger.Resubmit, ListingStatus.OnModeration)
            .Permit(ListingTrigger.Reject, ListingStatus.Rejected)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.Rejected)
            .Permit(ListingTrigger.Cancel, ListingStatus.Cancelled);

        _machine.Configure(ListingStatus.Cancelled)
            .Permit(ListingTrigger.Republish, ListingStatus.Published);
    }

    public bool CanFire(ListingTrigger trigger) => _machine.CanFire(trigger);

    public ListingStatus Fire(ListingTrigger trigger)
    {
        if (!_machine.CanFire(trigger))
            throw new InvalidOperationException(
                $"Недопустимый переход: невозможно выполнить '{trigger}' из статуса '{_machine.State}'.");

        _machine.Fire(trigger);
        return _machine.State;
    }
}