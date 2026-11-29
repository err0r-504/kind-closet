namespace kind_closet.Models.Enums;

public enum PointTransactionType
{
    TransferReward = 0,   // Начисление отдающему за завершённую передачу
    TransferPayment = 1,  // Списание у получающего при обмене за баллы
    InventoryBonus = 2,   // Начисление при сдаче вещей на пункт обмена (на будущее)
    SystemAdjustment = 3  // Ручная корректировка администратором
}