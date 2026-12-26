using Microsoft.AspNetCore.Identity;

namespace ShopLaptop.Infrastructure.Identity;

// Lives in Infrastructure, not Core, because Core must not reference Identity. Core entities refer to users by string UserId.
public class AppUser : IdentityUser
{
    public string FullName { get; set; } = "";
    public DateTime? CreatedAt { get; set; } // null: made before this was recorded
}
