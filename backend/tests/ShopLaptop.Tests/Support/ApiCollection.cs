namespace ShopLaptop.Tests.Support;

// All API tests share one DB, so they run in one collection (sequentially).
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>
{
    public const string Name = "Api";
}
