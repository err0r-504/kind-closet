namespace kind_closet.Models.Enums;

public enum PointStaffRole
{
    Manager = 1,
    Volunteer = 2
}

public enum ShiftStatus
{
    Open = 1,
    Assigned = 2,
    Completed = 3,
    Cancelled = 4
}

public enum InventoryOperationType
{
    Received = 1, // Приём вещей от пользователя
    Sorted = 2,   // Сортировка на пункте
    Issued = 3    // Выдача вещей
}