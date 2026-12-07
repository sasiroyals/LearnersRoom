package judge;

public class RandomNode {
    public int val;
    public RandomNode next, random;
    public RandomNode() {}
    public RandomNode(int val) { this.val = val; }
    public RandomNode(int val, RandomNode next, RandomNode random) { this.val = val; this.next = next; this.random = random; }
}
